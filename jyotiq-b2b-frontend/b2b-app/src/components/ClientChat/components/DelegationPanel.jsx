import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Users, Inbox, Send, CheckCircle2, Clock, Shield, ArrowRight,
    Loader2, RefreshCw, Check,
} from 'lucide-react';
import tenantService from '../../../services/tenantService';
import userAssignmentService from '../../../services/userAssignmentService';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import { StatCard, Card } from '../../ui';
import { getAuthItem } from '../../../utils/authSessionStorage.js';
import { useLanguage } from '../../../i18n';

/** Map normalized phone digits → astrologer `user_id` for merging GET assigned-clients */
function buildCustomerIdByPhoneMap(customersList) {
    const map = new Map();
    for (const c of customersList) {
        const d = userAssignmentService.clientNumberFromUser(c);
        if (!d) continue;
        map.set(d, c.user_id);
        if (d.length > 10) map.set(d.slice(-10), c.user_id);
    }
    return map;
}

const DelegationPanel = ({ customers = [], searchQuery = '' }) => {
    const { t } = useLanguage();
    const popup = useFeedbackPopup();
    const [teamMembers, setTeamMembers] = useState([]);
    const [delegationLog, setDelegationLog] = useState([]);
    const [isAssigning, setIsAssigning] = useState(false);
    const [syncingAssignments, setSyncingAssignments] = useState(false);

    const [assignments, setAssignments] = useState({});

    const [selectedCustomers, setSelectedCustomers] = useState([]);
    const [selectedDelegate, setSelectedDelegate] = useState(null);

    useEffect(() => {
        const fetchTeam = async () => {
            try {
                const business = JSON.parse(getAuthItem('business') || '{}');
                const tenantId = business.id || 1;
                const response = await tenantService.getTenantUsers(tenantId);
                if (response && response.data) {
                    setTeamMembers(response.data.map(u => ({
                        id: u.id,
                        name: u.full_name,
                        role: u.is_owner ? 'Owner' : 'Agent',
                        roleKey: u.is_owner ? 'clientChat.roleOwner' : 'clientChat.roleAgent',
                        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}`,
                    })));
                } else {
                    setTeamMembers([
                        { id: 101, name: 'Suhas Suryavanshi', role: 'Senior Agent', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=suhas' },
                        { id: 102, name: 'Rajesh Kumar', role: 'Support Lead', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=rajesh' },
                        { id: 103, name: 'Priya Sharma', role: 'Consultant', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=priya' },
                    ]);
                }
            } catch (err) {
                console.error('Failed to fetch team:', err);
            }
        };
        fetchTeam();
    }, []);

    const refreshAssignmentsFromApi = useCallback(async () => {
        if (!teamMembers.length) return;
        setSyncingAssignments(true);
        try {
            const phoneToUserId = buildCustomerIdByPhoneMap(customers);
            const next = {};
            await Promise.all(
                teamMembers.map(async (member) => {
                    const res = await userAssignmentService.getAssignedClients(member.id);
                    if (res == null) return;
                    const list = userAssignmentService.extractAssignedClientList(res);
                    for (const row of list) {
                        const num = userAssignmentService.normalizeClientNumberValue(
                            row.clientNumber ?? row.client_number ?? row.mobile ?? row.mobile_no ?? row.phone,
                        );
                        if (!num) continue;
                        const uid = phoneToUserId.get(num) ?? phoneToUserId.get(num.slice(-10));
                        if (uid != null) next[uid] = member.id;
                    }
                }),
            );
            setAssignments(next);
        } catch (err) {
            console.error('[Delegation] refresh assignments', err);
            popup.error(t('clientChat.loadAssignmentsFailed'));
        } finally {
            setSyncingAssignments(false);
        }
    }, [teamMembers, customers, popup, t]);

    useEffect(() => {
        refreshAssignmentsFromApi();
    }, [refreshAssignmentsFromApi]);

    const unassignedCustomers = useMemo(
        () => customers.filter(c => !assignments[c.user_id]),
        [customers, assignments],
    );

    const filteredUnassignedCustomers = useMemo(() => {
        const normalizedQuery = searchQuery.trim().toLowerCase();
        if (!normalizedQuery) return unassignedCustomers;

        return unassignedCustomers.filter((customer) => {
            const name = (customer.name || '').toLowerCase();
            const email = (customer.email || '').toLowerCase();
            const mobile = customer.mobile_no || '';
            return (
                name.includes(normalizedQuery) ||
                email.includes(normalizedQuery) ||
                mobile.includes(searchQuery)
            );
        });
    }, [unassignedCustomers, searchQuery]);

    const handleBatchDelegate = async () => {
        if (!selectedDelegate || selectedCustomers.length === 0) return;

        const selectedList = customers.filter(c => selectedCustomers.includes(c.user_id));
        const missingMobile = selectedList.filter((c) => !userAssignmentService.clientNumberFromUser(c));
        if (missingMobile.length) {
            popup.error(t('clientChat.assignNeedMobileBatch'));
            return;
        }

        const clients = selectedList.map((c) => ({
            clientNumber: userAssignmentService.clientNumberFromUser(c),
            clientName: (c.name || t('clientChat.clientFallback')).trim() || t('clientChat.clientFallback'),
        }));

        setIsAssigning(true);
        try {
            const res = await userAssignmentService.assignClients(selectedDelegate.id, clients);
            if (res == null) return;

            if (!userAssignmentService.isAssignClientsSuccess(res)) {
                const msg = res.responseMessage || res.message || res.error || t('clientChat.assignFailed');
                popup.error(typeof msg === 'string' ? msg : t('clientChat.assignFailed'));
                return;
            }

            popup.success(
                t('clientChat.assignedBatch')
                    .replace('{count}', String(clients.length))
                    .replace('{name}', selectedDelegate.name.split(' ')[0]),
            );
            setDelegationLog((prev) => [{
                id: Date.now(),
                delegate: selectedDelegate.name,
                count: selectedList.length,
                timestamp: new Date().toLocaleTimeString(),
                statusKey: 'clientChat.statusSuccess',
            }, ...prev]);

            await refreshAssignmentsFromApi();
            setSelectedDelegate(null);
            setSelectedCustomers([]);
        } catch (err) {
            console.error('[Delegation] assign-clients', err);
            popup.error(err?.message || t('clientChat.assignRequestFailed'));
        } finally {
            setIsAssigning(false);
        }
    };

    const listMaxH = 'max-h-[min(420px,46svh)]';

    return (
        <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#f0f2f5]">
            <div className="flex w-full min-w-0 flex-1 flex-col gap-3 overflow-y-auto custom-scrollbar p-3 sm:p-4">
                <div className="grid shrink-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <StatCard
                        icon={Inbox}
                        label={t('clientChat.unassignedQueue')}
                        value={unassignedCustomers.length}
                        accent="brand"
                    />
                    <StatCard
                        icon={Send}
                        label={t('clientChat.totalDelegated')}
                        value={Object.keys(assignments).length}
                        accent="blue"
                    />
                    <StatCard
                        icon={Users}
                        label={t('clientChat.availableAgents')}
                        value={teamMembers.length}
                        accent="teal"
                    />
                </div>

                <div className="grid shrink-0 grid-cols-1 gap-2.5 lg:grid-cols-3 lg:items-start">
                    <Card padding="md" className="flex flex-col">
                        <div className="mb-3 flex shrink-0 items-center justify-between">
                            <h4 className="text-[10px] font-semibold tracking-tight text-[#667781]">{t('clientChat.teamMembers')}</h4>
                            <span className="text-[10px] font-medium text-[#8696a0]">{teamMembers.length}</span>
                        </div>
                        <div className={`custom-scrollbar flex flex-col gap-2 overflow-y-auto pr-1 ${listMaxH}`}>
                            {teamMembers.map(member => (
                                <button
                                    key={member.id}
                                    type="button"
                                    onClick={() => setSelectedDelegate(member)}
                                    className={`flex shrink-0 items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                                        selectedDelegate?.id === member.id
                                            ? 'border-[#93c5fd] bg-[#eff6ff]'
                                            : 'border-[#e9edef] bg-[#f7f8fa] hover:border-[#dbeafe] hover:bg-white'
                                    }`}
                                >
                                    <div
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-semibold ${
                                            selectedDelegate?.id === member.id
                                                ? 'bg-[#1d4ed8] text-white'
                                                : 'bg-[#f0f2f5] text-[#667781]'
                                        }`}
                                    >
                                        {member.name.charAt(0)}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[12px] font-semibold text-[#111b21]">{member.name}</p>
                                        <p className="text-[10px] text-[#667781]">{member.roleKey ? t(member.roleKey) : member.role}</p>
                                    </div>
                                    {selectedDelegate?.id === member.id && (
                                        <CheckCircle2 size={14} className="shrink-0 text-[#1d4ed8]" strokeWidth={2.8} />
                                    )}
                                </button>
                            ))}
                        </div>
                    </Card>

                    <Card padding="md" className="flex flex-col">
                        <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
                            <h4 className="text-[10px] font-semibold tracking-tight text-[#667781]">{t('clientChat.unassignedCustomers')}</h4>
                            <button
                                type="button"
                                onClick={() =>
                                    setSelectedCustomers(
                                        selectedCustomers.length === filteredUnassignedCustomers.length
                                            ? []
                                            : filteredUnassignedCustomers.map(c => c.user_id),
                                    )}
                                className="text-[10px] font-semibold text-[#1d4ed8] transition-opacity hover:opacity-80"
                            >
                                {selectedCustomers.length === filteredUnassignedCustomers.length ? t('clientChat.deselectAll') : t('clientChat.selectAll')}
                            </button>
                        </div>
                        <div className={`custom-scrollbar flex flex-col gap-2 overflow-y-auto pr-1 ${listMaxH}`}>
                            {filteredUnassignedCustomers.map(customer => (
                                <div
                                    key={customer.user_id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() =>
                                        setSelectedCustomers(prev =>
                                            prev.includes(customer.user_id)
                                                ? prev.filter(id => id !== customer.user_id)
                                                : [...prev, customer.user_id],
                                        )}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            setSelectedCustomers(prev =>
                                                prev.includes(customer.user_id)
                                                    ? prev.filter(id => id !== customer.user_id)
                                                    : [...prev, customer.user_id],
                                            );
                                        }
                                    }}
                                    className={`flex shrink-0 cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all ${
                                        selectedCustomers.includes(customer.user_id)
                                            ? 'border-[#93c5fd] bg-[#eff6ff]'
                                            : 'border-[#e9edef] bg-[#f7f8fa] hover:bg-white'
                                    }`}
                                >
                                    <div
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-[11px] font-semibold transition-all ${
                                            selectedCustomers.includes(customer.user_id)
                                                ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                                                : 'border-[#e9edef] bg-white text-[#8696a0]'
                                        }`}
                                    >
                                        {selectedCustomers.includes(customer.user_id) ? (
                                            <Check size={16} strokeWidth={3} />
                                        ) : (
                                            customer.name?.charAt(0)
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[12px] font-semibold leading-tight text-[#111b21]">{customer.name}</p>
                                        <p className="mt-0.5 text-[10px] font-medium tracking-wide text-[#667781]">
                                            {customer.mobile_no || t('clientChat.noContactData')}
                                        </p>
                                    </div>
                                </div>
                            ))}
                            {filteredUnassignedCustomers.length === 0 && (
                                <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-[#e9edef] bg-[#f7f8fa] p-8">
                                    <p className="text-center text-[11px] text-[#667781]">{t('clientChat.noUnassignedFound')}</p>
                                </div>
                            )}
                        </div>
                    </Card>

                    <Card padding="md" className="flex flex-col">
                        <div className="mb-3 shrink-0">
                            <h4 className="text-[10px] font-semibold tracking-tight text-[#667781]">{t('clientChat.assignmentSummary')}</h4>
                        </div>
                        <div className="shrink-0 space-y-2">
                            <div className="flex items-center justify-between rounded-xl bg-[#f0f2f5] px-3 py-2.5">
                                <span className="text-[10px] text-[#667781]">{t('clientChat.selectedAgent')}</span>
                                <span className="truncate text-[10px] font-semibold text-[#111b21]">
                                    {selectedDelegate?.name ? selectedDelegate.name.split(' ')[0] : t('clientChat.none')}
                                </span>
                            </div>
                            <div className="flex items-center justify-between rounded-xl bg-[#f0f2f5] px-3 py-2.5">
                                <span className="text-[10px] text-[#667781]">{t('clientChat.customers')}</span>
                                <span className="text-[10px] font-semibold text-[#1d4ed8]">{selectedCustomers.length}</span>
                            </div>
                        </div>
                        <div className="mt-4 shrink-0 border-t border-[#e9edef] pt-4 text-center">
                            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e9edef] bg-white text-[#1d4ed8]">
                                <ArrowRight size={22} />
                            </div>
                            <h3 className="mb-1 text-[13px] font-semibold tracking-tight text-[#111b21]">{t('clientChat.assignCustomers')}</h3>
                            <p className="mx-auto max-w-[220px] text-[10px] font-medium leading-relaxed text-[#667781]">
                                {t('clientChat.transferringTo')
                                    .replace('{count}', String(selectedCustomers.length))
                                    .replace('{name}', selectedDelegate?.name ? selectedDelegate.name.split(' ')[0] : t('clientChat.memberFallback'))}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleBatchDelegate}
                            disabled={!selectedDelegate || selectedCustomers.length === 0 || isAssigning}
                            className={`mt-4 flex w-full shrink-0 items-center justify-center gap-2 rounded-xl py-3.5 text-[11px] font-semibold transition-all ${
                                !selectedDelegate || selectedCustomers.length === 0
                                    ? 'cursor-not-allowed bg-[#e9edef] text-[#8696a0]'
                                    : 'bg-[#1d4ed8] text-white hover:bg-[#1e40af] active:scale-[0.99]'
                            }`}
                        >
                            {isAssigning ? (
                                <Loader2 className="animate-spin" size={14} />
                            ) : (
                                <>
                                    <Shield size={14} />
                                    <span>{t('clientChat.assignSelected')}</span>
                                </>
                            )}
                        </button>
                    </Card>
                </div>

                <div className="shrink-0 pb-1">
                    <div className="mb-3 flex items-center justify-between px-0.5">
                        <h3 className="text-[12px] font-semibold text-[#111b21]">{t('clientChat.assignmentAuditLog')}</h3>
                        <button
                            type="button"
                            disabled={syncingAssignments || !teamMembers.length}
                            onClick={() => refreshAssignmentsFromApi()}
                            className="flex items-center gap-2 text-[10px] font-semibold text-[#1d4ed8] transition-opacity hover:opacity-80 disabled:pointer-events-none disabled:opacity-40"
                        >
                            <RefreshCw size={12} className={syncingAssignments ? 'animate-spin' : ''} />
                            {t('clientChat.syncFromServer')}
                        </button>
                    </div>

                    <Card padding="none" className="overflow-hidden">
                        {delegationLog.length === 0 ? (
                            <div className="flex flex-col items-center bg-[#f7f8fa] px-6 py-12">
                                <Clock size={40} className="mb-4 text-[#e9edef]" />
                                <p className="text-[11px] font-medium text-[#667781]">{t('clientChat.noRecentAssignments')}</p>
                            </div>
                        ) : (
                            <table className="w-full bg-white">
                                <thead>
                                    <tr className="bg-[#f7f8fa]">
                                        <th className="border-b border-[#e9edef] px-6 py-3 text-left text-[10px] font-semibold text-[#667781] lg:px-8 lg:py-4">
                                            {t('clientChat.colTeamMember')}
                                        </th>
                                        <th className="border-b border-[#e9edef] px-6 py-3 text-left text-[10px] font-semibold text-[#667781] lg:px-8 lg:py-4">
                                            {t('clientChat.customers')}
                                        </th>
                                        <th className="border-b border-[#e9edef] px-6 py-3 text-left text-[10px] font-semibold text-[#667781] lg:px-8 lg:py-4">
                                            {t('clientChat.colTimestamp')}
                                        </th>
                                        <th className="border-b border-[#e9edef] px-6 py-3 text-right text-[10px] font-semibold text-[#667781] lg:px-8 lg:py-4">
                                            {t('clientChat.colStatus')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#e9edef]">
                                    {delegationLog.map(log => (
                                        <tr key={log.id} className="transition-colors hover:bg-[#f7f8fa]/80">
                                            <td className="px-6 py-3.5 lg:px-8 lg:py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-2 w-2 shrink-0 rounded-full bg-[#1d4ed8]" />
                                                    <span className="text-[11px] font-semibold text-[#111b21]">{log.delegate}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-3.5 text-[11px] font-medium text-[#3b4a54] lg:px-8 lg:py-4">
                                                {t('clientChat.customersCount').replace('{count}', String(log.count))}
                                            </td>
                                            <td className="px-6 py-3.5 text-[11px] font-medium text-[#667781] lg:px-8 lg:py-4">
                                                {log.timestamp}
                                            </td>
                                            <td className="px-6 py-3.5 text-right lg:px-8 lg:py-4">
                                                <span className="inline-block rounded-lg bg-[#dbeafe] px-2.5 py-1 text-[10px] font-semibold text-[#1d4ed8]">
                                                    {log.statusKey ? t(log.statusKey) : log.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default DelegationPanel;
