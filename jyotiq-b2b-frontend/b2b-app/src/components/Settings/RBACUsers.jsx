import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  MoreVertical,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Mail,
  Clock,
  ArrowUpDown,
} from 'lucide-react';
import tenantService from '../../services/tenantService';
import authService from '../../services/authService';
import { checkPricingAccess } from '../../services/pricingService';
import { useToast } from '../shared/Toast';
import PageWrapper from '../Layout/PageWrapper';
import { StatCard, StatCardRow, SubPageWrapper, Badge, SpinnerPage } from '../ui';
import { useLanguage } from '../../i18n';
import useBusinessProfileGate from '../../hooks/useBusinessProfileGate.js';
import BusinessProfileIncompleteCard from '../BusinessProfile/BusinessProfileIncompleteCard.jsx';
import TeamSeatUsageSection from './TeamSeatUsageSection.jsx';
import AddUserModal from './AddUserModal.jsx';
import { CapacityUpgradeFlowModal } from '../CapacityUpgrade';
import { shouldShowCapacityUpgradeFlow } from '../../utils/capacityUpgradeRules.js';
import useCapacityUpgradePaymentReturn from '../../hooks/useCapacityUpgradePaymentReturn.js';

const RBACUsers = () => {
  const { t } = useLanguage();
  const {
    tenantId,
    handleProfileComplete,
    isChecking,
    isMissing,
    isReady,
  } = useBusinessProfileGate();

  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [capacityFlowOpen, setCapacityFlowOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userQuota, setUserQuota] = useState(null);
  const [checkingQuota, setCheckingQuota] = useState(true);
  const [refreshingQuota, setRefreshingQuota] = useState(false);
  const [quotaError, setQuotaError] = useState('');
  const toast = useToast();

  const tx = useCallback((key, vars = {}) => {
    let text = t(`users.${key}`);
    if (text === `users.${key}`) return key;
    Object.entries(vars).forEach(([name, value]) => {
      text = text.replace(`{${name}}`, String(value));
    });
    return text;
  }, [t]);

  const bpt = (key, fallback) => {
    const v = t(`businessProfile.${key}`);
    return v && v !== `businessProfile.${key}` ? v : fallback;
  };

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    role: 'developer',
  });

  const fetchUsers = useCallback(async () => {
    if (!tenantId) return;

    try {
      setLoading(true);
      setError(null);

      const response = await tenantService.getTenantUsers(tenantId);
      if (response && response.data) {
        const apiUsers = response.data.map((user, index) => ({
          id: user.id || index,
          name: user.full_name || '',
          email: user.email || '',
          roleKey: user.is_owner ? 'Owner' : (user.member_code?.includes('ADMIN') ? 'Admin' : 'Member'),
          isOwner: Boolean(user.is_owner),
          status: user.membership_status || 'INACTIVE',
          joinedAt: user.joined_at || null,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id || index}`,
        }));
        setUsers(apiUsers);
      }
    } catch (err) {
      console.error('❌ RBAC Page Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  const fetchUserQuota = useCallback(async (tenantId, isRefresh = false) => {
    try {
      if (isRefresh) setRefreshingQuota(true);
      else setCheckingQuota(true);
      setQuotaError('');

      const access = await checkPricingAccess({
        tenantId,
        serviceCode: 'USERS',
        requestedQuantity: 1,
      });
      setUserQuota(access);
      return access;
    } catch (err) {
      console.error('❌ User quota check error:', err);
      setUserQuota(null);
      setQuotaError(err.message || tx('userQuotaCheckFailed'));
      return null;
    } finally {
      setCheckingQuota(false);
      setRefreshingQuota(false);
    }
  }, []);

  const handleRefreshQuota = useCallback(() => {
    if (tenantId) {
      fetchUserQuota(tenantId, true);
    }
  }, [fetchUserQuota, tenantId]);

  useEffect(() => {
    if (!isReady || !tenantId) return;
    fetchUsers();
    fetchUserQuota(tenantId);
  }, [isReady, tenantId, fetchUsers, fetchUserQuota]);

  const onProfileComplete = useCallback(
    (business) => {
      handleProfileComplete(business);
      setLoading(true);
      setCheckingQuota(true);
    },
    [handleProfileComplete],
  );

  const userLimit = userQuota?.effectiveLimit;
  const userUsage = userQuota?.currentUsage ?? users.length;

  const filteredUsers = users.filter((u) => {
    const name = (u.name || tx('unknownUser')).toLowerCase();
    const email = (u.email || tx('noEmailProvided')).toLowerCase();
    const q = searchTerm.toLowerCase();
    return name.includes(q) || email.includes(q);
  });

  const roleLabelFor = (roleKey) => {
    if (roleKey === 'Owner') return tx('roleOwner');
    if (roleKey === 'Admin') return tx('roleAdmin');
    return tx('roleMember');
  };

  const handleOpenAddUser = async () => {
    if (!tenantId) {
      toast.error(tx('toastCompleteProfileFirst'));
      return;
    }

    const access = await fetchUserQuota(tenantId);
    if (!access) {
      toast.error(quotaError || tx('userQuotaCheckFailed'));
      return;
    }

    if (shouldShowCapacityUpgradeFlow(access)) {
      setCapacityFlowOpen(true);
      return;
    }

    setIsModalOpen(true);
  };

  const handleCapacityFlowComplete = () => {
    setCapacityFlowOpen(false);
    setIsModalOpen(true);
  };

  useCapacityUpgradePaymentReturn({
    serviceCode: 'USERS',
    toast,
    onPaymentSuccess: () => {
      if (tenantId) {
        fetchUserQuota(tenantId, true);
      }
      handleCapacityFlowComplete();
    },
  });

  const handleAddUser = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!tenantId) {
        toast.error(tx('toastCompleteProfileFirst'));
        return;
      }

      const access = await checkPricingAccess({
        tenantId,
        serviceCode: 'USERS',
        requestedQuantity: 1,
      });
      setUserQuota(access);

      if (shouldShowCapacityUpgradeFlow(access)) {
        setCapacityFlowOpen(true);
        return;
      }

      const regResponse = await authService.register(formData);

      if (regResponse.responseCode === '00') {
        const newUserId = regResponse.data.id;
        const randomNum = Math.floor(100 + Math.random() * 900);
        const memberCode = `MEM-${randomNum}`;

        const assignData = {
          userId: newUserId,
          memberCode,
          membershipStatus: 'ACTIVE',
          isOwner: false,
        };

        const assignResponse = await tenantService.assignUserToTenant(tenantId, assignData);

        if (assignResponse.responseCode === '00') {
          toast.success(tx('toastUserAdded'));
          setIsModalOpen(false);
          setFormData({ fullName: '', email: '', mobile: '', password: '', role: 'developer' });
          fetchUsers();
          fetchUserQuota(tenantId);
        } else {
          toast.error(assignResponse.responseMessage || tx('toastAssignFailed'));
        }
      } else {
        toast.error(regResponse.responseMessage || tx('toastAssignFailed'));
      }
    } catch (err) {
      console.error('❌ Add User Error:', err);
      toast.error(err.message || tx('toastUnexpectedError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRoleBadge = (roleKey, roleLabel) => {
    switch (roleKey) {
      case 'Owner':
        return <Badge variant="violet"><ShieldCheck size={11} className="mr-0.5" /> {roleLabel}</Badge>;
      case 'Admin':
        return <Badge variant="info"><Shield size={11} className="mr-0.5" /> {roleLabel}</Badge>;
      case 'Member':
        return <Badge variant="success"><Shield size={11} className="mr-0.5" /> {roleLabel}</Badge>;
      default:
        return <Badge variant="neutral"><Shield size={11} className="mr-0.5" /> {roleLabel}</Badge>;
    }
  };

  const getStatusBadge = (status) => {
    const normalizedStatus = status?.toUpperCase();
    switch (normalizedStatus) {
      case 'ACTIVE':
        return <Badge variant="success" dot>{status}</Badge>;
      case 'INACTIVE':
        return <Badge variant="neutral" dot>{status}</Badge>;
      case 'PENDING':
        return <Badge variant="warning" dot>{status}</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const addUserDisabled = checkingQuota;

  if (isChecking) {
    return (
      <PageWrapper title={t('users.title')} subtitle={t('users.subtitle')} icon={Users}>
        <SubPageWrapper>
          <SpinnerPage label={t('users.loadingTeam')} />
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  if (isMissing) {
    return (
      <PageWrapper title={t('users.title')} subtitle={t('users.subtitle')} icon={Users}>
        <SubPageWrapper>
          <BusinessProfileIncompleteCard
            subtitle={bpt(
              'usersSubtitle',
              'Set up your business profile to invite team members and manage roles.',
            )}
            onComplete={onProfileComplete}
          />
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={t('users.title')}
      subtitle={t('users.subtitle')}
      icon={Users}
      searchQuery={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder={tx('searchTeamMembers')}
      headerRight={
        <button
          type="button"
          onClick={handleOpenAddUser}
          disabled={addUserDisabled}
          className="flex h-9 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={14} />
          {t('users.addUser')}
        </button>
      }
      contentClass="min-h-0"
    >
      <SubPageWrapper innerClassName="space-y-3">
        <TeamSeatUsageSection
          userQuota={userQuota}
          checkingQuota={checkingQuota}
          quotaError={quotaError}
          onRefresh={handleRefreshQuota}
          refreshing={refreshingQuota}
          onAddUser={handleOpenAddUser}
          addUserDisabled={addUserDisabled}
        />

        <StatCardRow columns={3}>
          <StatCard
            icon={Users}
            label={t('users.totalUsers')}
            value={users.length}
            accent="brand"
            subtext={t('users.activeTeam')}
          />
          <StatCard
            icon={Shield}
            label={t('users.activeRoles')}
            value={new Set(users.map((u) => u.role)).size}
            accent="violet"
            subtext={t('users.definedRoles')}
          />
          <StatCard
            icon={ShieldAlert}
            label={t('users.pendingInvites')}
            value={users.filter((u) => u.status === 'PENDING').length}
            accent="amber"
            subtext={t('users.awaitingResponse')}
          />
        </StatCardRow>

        <div className="rounded-xl border border-[#e9edef] bg-white shadow-sm overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[#f0f2f5] bg-[#fafbfc] flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-[#111b21]">
              {t('users.activeTeam')}
              <span className="ml-1.5 text-[#8696a0] font-medium">({filteredUsers.length})</span>
            </p>
            <button
              type="button"
              className="flex items-center gap-1 text-[11px] font-semibold text-[#667781] hover:text-[#1d4ed8] transition-colors"
            >
              {t('users.lastActive')} <ArrowUpDown size={12} />
            </button>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3">
                <div className="w-9 h-9 border-[3px] border-[#1d4ed8]/20 border-t-[#1d4ed8] rounded-full animate-spin" />
                <p className="text-[12px] text-[#667781] font-medium">{t('users.loadingTeam')}</p>
              </div>
            ) : error ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-center px-4">
                <div className="p-3 bg-[#fdecea] text-[#e53935] rounded-xl">
                  <ShieldAlert size={28} />
                </div>
                <p className="text-[13px] font-bold text-[#111b21]">{t('users.failedToLoad')}</p>
                <p className="text-[12px] text-[#667781] max-w-xs">{error}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-1 px-4 py-1.5 bg-[#1d4ed8] text-white rounded-lg text-[12px] font-semibold hover:bg-[#1e40af] transition-colors"
                >
                  Try Again
                </button>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-center px-4">
                <div className="p-3 bg-[#eff6ff] text-[#1d4ed8] rounded-xl">
                  <Users size={28} />
                </div>
                <p className="text-[13px] font-bold text-[#111b21]">
                  {searchTerm ? t('users.noSearchResults') : t('users.noUsersFound')}
                </p>
                <p className="text-[12px] text-[#667781] max-w-sm">
                  {searchTerm ? t('users.noSearchResultsDesc') : t('users.noUsersDesc')}
                </p>
                {!searchTerm && (
                  <button
                    type="button"
                    onClick={handleOpenAddUser}
                    disabled={addUserDisabled}
                    className="mt-1 flex items-center gap-1.5 px-4 py-2 bg-[#1d4ed8] text-white rounded-full text-[12px] font-semibold hover:bg-[#1e40af] transition-colors disabled:opacity-50"
                  >
                    <Plus size={14} />
                    {t('users.addUser')}
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#fafbfc]">
                    <th className="px-4 py-2.5 text-left text-[10px] font-bold text-[#667781] uppercase tracking-wider border-b border-[#e9edef]">
                      {t('users.userDetails')}
                    </th>
                    <th className="px-4 py-2.5 text-left text-[10px] font-bold text-[#667781] uppercase tracking-wider border-b border-[#e9edef]">
                      {t('users.roleAccess')}
                    </th>
                    <th className="px-4 py-2.5 text-left text-[10px] font-bold text-[#667781] uppercase tracking-wider border-b border-[#e9edef]">
                      {t('common.status')}
                    </th>
                    <th className="px-4 py-2.5 text-left text-[10px] font-bold text-[#667781] uppercase tracking-wider border-b border-[#e9edef]">
                      {t('users.lastActive')}
                    </th>
                    <th className="px-4 py-2.5 text-right text-[10px] font-bold text-[#667781] uppercase tracking-wider border-b border-[#e9edef]">
                      {t('common.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f5]">
                  {filteredUsers.map((user) => {
                    const displayName = user.name || tx('unknownUser');
                    const displayEmail = user.email || tx('noEmailProvided');
                    const roleLabel = roleLabelFor(user.roleKey);
                    const permissions = user.isOwner ? tx('fullAccess') : tx('standardAccess');
                    const lastActive = user.joinedAt
                      ? new Date(user.joinedAt).toLocaleDateString()
                      : tx('never');
                    return (
                    <tr key={user.id} className="hover:bg-[#f8fafc] transition-colors group">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={user.avatar}
                            alt={displayName}
                            className="w-8 h-8 rounded-full border border-[#e9edef]"
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#111b21] truncate">
                              {displayName}
                            </div>
                            <div className="text-[11px] text-[#667781] truncate flex items-center gap-1">
                              <Mail size={11} className="shrink-0" /> {displayEmail}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          {getRoleBadge(user.roleKey, roleLabel)}
                          <span className="text-[10px] text-[#8696a0] font-medium">
                            {permissions}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(user.status)}</td>
                      <td className="px-4 py-3">
                        <div className="text-[12px] font-medium text-[#3b4a54] flex items-center gap-1">
                          <Clock size={12} className="text-[#8696a0]" />
                          {lastActive}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          className="p-1.5 text-[#8696a0] hover:text-[#1d4ed8] hover:bg-[#eff6ff] rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        >
                          <MoreVertical size={16} />
                        </button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {filteredUsers.length > 0 && (
            <div className="px-3.5 py-2 border-t border-[#f0f2f5] bg-[#fafbfc] flex items-center justify-between">
              <p className="text-[10px] text-[#667781] font-medium">
                {filteredUsers.length} {t('common.members')}
              </p>
            </div>
          )}
        </div>

        <p className="text-[10px] text-[#8696a0] text-center pb-1">
          {t('users.securityDesc')}
        </p>
      </SubPageWrapper>

      <CapacityUpgradeFlowModal
        open={capacityFlowOpen}
        onClose={() => setCapacityFlowOpen(false)}
        serviceCode="USERS"
        serviceLabel={t('users.title')}
        pricingAccess={userQuota}
        onComplete={handleCapacityFlowComplete}
      />

      <AddUserModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleAddUser}
        isSubmitting={isSubmitting}
        formData={formData}
        setFormData={setFormData}
        userQuota={userQuota}
        checkingQuota={checkingQuota}
        quotaError={quotaError}
        onRetryQuota={handleRefreshQuota}
      />
    </PageWrapper>
  );
};

export default RBACUsers;
