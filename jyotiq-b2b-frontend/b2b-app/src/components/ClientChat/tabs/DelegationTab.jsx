import React from 'react';
import DelegationPanel from '../components/DelegationPanel';

const DelegationTab = ({ users, searchQuery }) => (
    <div className="flex h-full min-h-0 animate-in fade-in duration-500 bg-[#f0f2f5]">
        <div className="flex min-h-0 flex-1 overflow-hidden bg-[#f0f2f5]">
            <DelegationPanel customers={users} searchQuery={searchQuery} />
        </div>
    </div>
);

export default DelegationTab;
