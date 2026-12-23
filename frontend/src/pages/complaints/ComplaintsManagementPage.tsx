import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Button,
  Table,
  Modal,
  Form,
  Input,
  Select,
  Tag,
  Tooltip,
  Space,
  Popconfirm,
  message,
  Spin,
  Empty,
  Badge,
  Divider,
  Segmented,
  Switch,
} from 'antd';
import {
  SearchOutlined,
  EyeOutlined,
  MessageOutlined,
  EditOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  UserOutlined,
  PhoneOutlined,
  MailOutlined,
  SendOutlined,
  TagOutlined,
  FileTextOutlined,
  FilterOutlined,
  RedoOutlined,
  TableOutlined,
  AppstoreOutlined,
} from '@ant-design/icons';
import {
  getAllComplaints,
  getComplaintById,
  updateComplaintStatus,
  getComplaintStats,
  deleteComplaint,
  submitAdminResponse,
  Complaint,
  ComplaintStats,
  ComplaintFilters,
} from '../../services/apiService';
import { useAuth } from '../../components/Auth/AuthContext';

const ComplaintsManagementPage: React.FC = () => {
  const { isAdmin, isManager } = useAuth();
  const canManage = Boolean(isAdmin || isManager);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState<ComplaintStats>({
    total: 0,
    pending: 0,
    in_progress: 0,
    resolved: 0,
    closed: 0,
    highPriority: 0,
    mediumPriority: 0,
    lowPriority: 0,
  });
  const [loading, setLoading] = useState(false);

  // Filter & View States
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Modal States
  const [viewingComplaint, setViewingComplaint] = useState<Complaint | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  // Response Modal States
  const [respondingComplaint, setRespondingComplaint] = useState<Complaint | null>(null);
  const [isResponseModalOpen, setIsResponseModalOpen] = useState(false);
  const [responseMessage, setResponseMessage] = useState('');
  const [responseStatus, setResponseStatus] = useState<'In Progress' | 'Resolved' | 'Closed'>('Resolved');
  const [sendingResponse, setSendingResponse] = useState(false);

  // Status Edit Modal States
  const [editingComplaint, setEditingComplaint] = useState<Complaint | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStatus, setEditStatus] = useState<string>('Pending');
  const [editPriority, setEditPriority] = useState<string>('Medium');
  const [editNotes, setEditNotes] = useState<string>('');
  const [notifyCustomer, setNotifyCustomer] = useState<boolean>(true);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    loadComplaints();
    loadStats();
  }, [statusFilter, priorityFilter, typeFilter]);

  const loadComplaints = async () => {
    try {
      setLoading(true);
      const filters: ComplaintFilters = {
        status: statusFilter !== 'all' ? statusFilter : undefined,
        priority: priorityFilter !== 'all' ? priorityFilter : undefined,
        complaint_type: typeFilter !== 'all' ? typeFilter : undefined,
        search: searchText.trim() || undefined,
      };
      const data = await getAllComplaints(filters);
      setComplaints(data || []);
    } catch (err: any) {
      message.error(err?.message || 'Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const data = await getComplaintStats();
      if (data) setStats(data);
    } catch (e) {
      // non-blocking
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadComplaints();
  };

  const handleOpenView = async (record: Complaint) => {
    try {
      const details = await getComplaintById(record.complaint_id);
      setViewingComplaint(details || record);
    } catch (e) {
      setViewingComplaint(record);
    }
    setIsViewModalOpen(true);
  };

  const handleOpenResponse = (record: Complaint) => {
    setRespondingComplaint(record);
    setResponseMessage(record.admin_response || '');
    setResponseStatus(record.status === 'Pending' ? 'Resolved' : (record.status as any) || 'Resolved');
    setNotifyCustomer(true);
    setIsResponseModalOpen(true);
  };

  const handleSendResponse = async () => {
    if (!respondingComplaint) return;
    if (!responseMessage.trim()) {
      message.warning('Please write a response message.');
      return;
    }

    try {
      setSendingResponse(true);
      const res = await submitAdminResponse(
        respondingComplaint.complaint_id,
        responseMessage.trim(),
        responseStatus,
        notifyCustomer
      );

      message.success(
        res?.message || `Response saved and status updated to "${responseStatus}".`
      );
      setIsResponseModalOpen(false);
      setRespondingComplaint(null);
      setResponseMessage('');
      loadComplaints();
      loadStats();
    } catch (err: any) {
      message.error(err?.message || 'Failed to submit response');
    } finally {
      setSendingResponse(false);
    }
  };

  const handleOpenEdit = (record: Complaint) => {
    setEditingComplaint(record);
    setEditStatus(record.status);
    setEditPriority(record.priority);
    setEditNotes(record.resolution_notes || '');
    setNotifyCustomer(true);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingComplaint) return;
    try {
      setSavingEdit(true);
      const res = await updateComplaintStatus(editingComplaint.complaint_id, {
        status: editStatus,
        priority: editPriority,
        resolution_notes: editNotes,
        notify_customer: notifyCustomer,
      });
      message.success(res?.message || 'Complaint status updated successfully');
      setIsEditModalOpen(false);
      setEditingComplaint(null);
      loadComplaints();
      loadStats();
    } catch (err: any) {
      message.error(err?.message || 'Failed to update complaint');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteComplaint(id);
      message.success('Complaint deleted successfully');
      loadComplaints();
      loadStats();
    } catch (err: any) {
      message.error(err?.message || 'Failed to delete complaint');
    }
  };

  const getPriorityTag = (priority?: string) => {
    switch (priority) {
      case 'Critical':
        return <Tag color="magenta">Critical</Tag>;
      case 'High':
        return <Tag color="red">High</Tag>;
      case 'Medium':
        return <Tag color="orange">Medium</Tag>;
      case 'Low':
        return <Tag color="blue">Low</Tag>;
      default:
        return <Tag>{priority || 'Medium'}</Tag>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Resolved':
        return (
          <span className="badge-emerald text-emerald-700 dark:text-emerald-300 text-xs px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1">
            <CheckCircleOutlined /> Resolved
          </span>
        );
      case 'In Progress':
        return (
          <span className="badge-indigo text-[#047857] dark:text-[#A7F3D0] text-xs px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1">
            <ClockCircleOutlined /> In Progress
          </span>
        );
      case 'Closed':
        return (
          <span className="bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1">
            Closed
          </span>
        );
      default:
        return (
          <span className="badge-amber text-amber-700 dark:text-amber-300 text-xs px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1">
            <ExclamationCircleOutlined /> Pending
          </span>
        );
    }
  };

  const getTypeLabel = (type?: string) => {
    switch (type) {
      case 'services':
        return 'Service Quality';
      case 'prices':
        return 'Pricing & Billing';
      case 'availability':
        return 'Availability & Delay';
      case 'staff':
        return 'Staff Conduct';
      case 'hygiene':
        return 'Cleanliness';
      default:
        return type || 'Other';
    }
  };

  const columns = [
    {
      title: 'Reference / ID',
      dataIndex: 'reference_number',
      key: 'reference_number',
      width: 140,
      render: (ref: string, record: Complaint) => (
        <div>
          <span className="font-mono text-xs font-bold text-[#047857] dark:text-[#10B981] block">
            {ref || `#CMP-${record.complaint_id}`}
          </span>
          <span className="text-[10px] text-slate-400">
            {new Date(record.created_at).toLocaleDateString()}
          </span>
        </div>
      ),
    },
    {
      title: 'Customer Submitter',
      key: 'customer',
      width: 180,
      render: (_: any, record: Complaint) => (
        <div>
          <div className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1">
            <UserOutlined className="text-slate-400 text-[10px]" />
            <span>{record.name || 'Anonymous Customer'}</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 truncate">
            <MailOutlined className="text-[10px]" />
            <span className="truncate">{record.email || '—'}</span>
          </div>
          {record.phone_number && (
            <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
              <PhoneOutlined className="text-[9px]" />
              <span>{record.phone_number}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Type & Subject',
      key: 'title',
      render: (_: any, record: Complaint) => (
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {getTypeLabel(record.complaint_type)}
            </span>
            {record.service_name && (
              <span className="text-[10px] text-[#047857] dark:text-[#10B981] font-semibold truncate">
                ✂️ {record.service_name}
              </span>
            )}
          </div>
          <div
            onClick={() => handleOpenView(record)}
            className="font-bold text-slate-900 dark:text-white text-sm hover:text-[#047857] dark:hover:text-[#10B981] cursor-pointer transition-colors line-clamp-1"
            title="Click to view details"
          >
            {record.title}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 line-clamp-1 mt-0.5">
            {record.description}
          </p>
        </div>
      ),
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      width: 100,
      render: (priority: string) => getPriorityTag(priority),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (status: string) => getStatusBadge(status),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 150,
      render: (_: any, record: Complaint) => (
        <Space size="small">
          <Tooltip title="View Details">
            <Button
              type="text"
              icon={<EyeOutlined className="text-blue-600 dark:text-blue-400" />}
              onClick={() => handleOpenView(record)}
              className="hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg"
            />
          </Tooltip>

          <Tooltip title="Respond to Customer">
            <Button
              type="text"
              icon={<MessageOutlined className="text-[#047857] dark:text-[#10B981]" />}
              onClick={() => handleOpenResponse(record)}
              className="hover:bg-[#ECFDF5] dark:hover:bg-[#064E3B]/40 rounded-lg"
            />
          </Tooltip>

          {canManage && (
            <>
              <Tooltip title="Edit Status / Priority">
                <Button
                  type="text"
                  icon={<EditOutlined className="text-slate-600 dark:text-slate-300" />}
                  onClick={() => handleOpenEdit(record)}
                  className="hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                />
              </Tooltip>

              <Popconfirm
                title="Delete Complaint"
                description="Are you sure you want to permanently delete this complaint record?"
                onConfirm={() => handleDelete(record.complaint_id)}
                okText="Yes, Delete"
                cancelText="Cancel"
                okButtonProps={{ danger: true }}
              >
                <Tooltip title="Delete Complaint">
                  <Button type="text" danger icon={<DeleteOutlined />} className="rounded-lg" />
                </Tooltip>
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
            Customer Complaints & Resolutions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Review customer feedback across services, pricing, availability, and staff conduct with direct response workflows.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            icon={<RedoOutlined />}
            onClick={() => {
              loadComplaints();
              loadStats();
            }}
            className="rounded-xl flex items-center gap-1 text-xs font-semibold"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-sm">
          <span className="text-xs font-bold text-slate-400 dark:text-slate-300 uppercase tracking-wider block mb-1">
            Total Filed
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-700/50 shadow-sm">
          <span className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider block mb-1">
            Pending Review
          </span>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{stats.pending}</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#ECFDF5]/70 dark:bg-[#064E3B]/40 border border-[#A7F3D0]/80 dark:border-indigo-700/50 shadow-sm">
          <span className="text-xs font-bold text-[#047857] dark:text-[#A7F3D0] uppercase tracking-wider block mb-1">
            In Progress
          </span>
          <div className="text-2xl font-black text-[#047857] dark:text-[#10B981]">{stats.in_progress}</div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-700/50 shadow-sm">
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block mb-1">
            Resolved
          </span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{stats.resolved}</div>
        </div>
      </div>

      {/* Main Card with Interactive Toggles & Views */}
      <Card className="glass-card !border-slate-200/80 dark:!border-slate-700/80 !shadow-sm overflow-hidden">
        {/* Top Control Bar: Status Filter Toggle & View Mode Toggle */}
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 mb-6 pb-5 border-b border-slate-200/70 dark:border-slate-800/70">
          {/* Status Segmented Toggle */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider hidden sm:inline flex-shrink-0 mr-1">
              Status:
            </span>
            <div className="p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-inner flex items-center gap-1">
              {[
                { key: 'all', label: 'All Complaints', count: stats.total, color: 'text-slate-700 dark:text-slate-200' },
                { key: 'Pending', label: 'Pending', count: stats.pending, color: 'text-amber-600 dark:text-amber-400', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' },
                { key: 'In Progress', label: 'In Progress', count: stats.in_progress, color: 'text-[#047857] dark:text-[#10B981]', badge: 'bg-[#D1FAE5] text-indigo-800 dark:bg-[#064E3B]/60 dark:text-[#A7F3D0]' },
                { key: 'Resolved', label: 'Resolved', count: stats.resolved, color: 'text-emerald-600 dark:text-emerald-400', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' },
                { key: 'Closed', label: 'Closed', count: stats.closed, color: 'text-slate-500', badge: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400' },
              ].map((tab) => {
                const isActive = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-700 scale-[1.02]'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${tab.badge || 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* View Mode Toggle Switch */}
          <div className="flex items-center gap-3 self-end xl:self-auto flex-shrink-0">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider hidden sm:inline">
              Layout:
            </span>
            <Segmented
              value={viewMode}
              onChange={(val) => setViewMode(val as 'table' | 'cards')}
              options={[
                {
                  value: 'table',
                  icon: <TableOutlined />,
                  label: <span className="font-semibold text-xs">Table</span>,
                },
                {
                  value: 'cards',
                  icon: <AppstoreOutlined />,
                  label: <span className="font-semibold text-xs">Grid Cards</span>,
                },
              ]}
              className="p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-inner"
            />
          </div>
        </div>

        {/* Secondary Filter Controls */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-6">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md w-full">
            <SearchOutlined className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search reference #, customer name, email, or issue..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="input-modern pl-10 pr-9"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              style={{ width: 170 }}
              options={[
                { value: 'all', label: 'All Complaint Types' },
                { value: 'services', label: 'Service Quality' },
                { value: 'prices', label: 'Pricing & Billing' },
                { value: 'availability', label: 'Availability & Delay' },
                { value: 'staff', label: 'Staff Conduct' },
                { value: 'hygiene', label: 'Cleanliness' },
                { value: 'other', label: 'Other' },
              ]}
            />

            <Select
              value={priorityFilter}
              onChange={setPriorityFilter}
              style={{ width: 135 }}
              options={[
                { value: 'all', label: 'All Priorities' },
                { value: 'Critical', label: 'Critical' },
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </div>
        </div>

        {/* Dynamic Display: Table View OR Cards Grid View */}
        <Spin spinning={loading}>
          {complaints.length === 0 ? (
            <Empty description="No complaints matching selected criteria" className="py-12" />
          ) : viewMode === 'table' ? (
            <Table
              columns={columns}
              dataSource={complaints}
              rowKey="complaint_id"
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `Total ${total} complaints`,
              }}
            />
          ) : (
            /* Cards Grid View */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {complaints.map((item) => (
                <div
                  key={item.complaint_id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group relative"
                >
                  <div>
                    {/* Top Row: Ref + Status */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-xs font-bold text-[#047857] dark:text-[#10B981] bg-[#ECFDF5] dark:bg-[#064E3B]/40 px-2 py-0.5 rounded-lg border border-indigo-100 dark:border-indigo-900/40">
                        {item.reference_number || `#CMP-${item.complaint_id}`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {getPriorityTag(item.priority)}
                        {getStatusBadge(item.status)}
                      </div>
                    </div>

                    {/* Type Badge */}
                    <div className="flex items-center gap-1.5 mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {getTypeLabel(item.complaint_type)}
                      </span>
                      {item.service_name && (
                        <span className="text-[10px] text-[#047857] dark:text-[#10B981] font-semibold truncate">
                          ✂️ {item.service_name}
                        </span>
                      )}
                    </div>

                    {/* Title & Description */}
                    <h3
                      onClick={() => handleOpenView(item)}
                      className="font-bold text-slate-900 dark:text-white text-base hover:text-[#047857] dark:hover:text-[#10B981] cursor-pointer transition-colors line-clamp-1 mb-1"
                    >
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">
                      {item.description}
                    </p>

                    {/* Customer Info */}
                    <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800/60 mb-4 text-xs space-y-1">
                      <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-medium">
                        <span className="flex items-center gap-1.5 truncate">
                          <UserOutlined className="text-slate-400" />
                          <span className="truncate">{item.name || 'Anonymous'}</span>
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate flex items-center gap-1.5">
                        <MailOutlined className="text-[10px]" />
                        <span className="truncate">{item.email || '—'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Button
                      type="default"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => handleOpenView(item)}
                      className="rounded-lg text-xs"
                    >
                      Details
                    </Button>

                    <Space size="small">
                      <Button
                        type="primary"
                        size="small"
                        icon={<MessageOutlined />}
                        onClick={() => handleOpenResponse(item)}
                        className="rounded-lg text-xs bg-[#047857] hover:bg-[#064E3B]"
                      >
                        Respond
                      </Button>

                      {canManage && (
                        <Popconfirm
                          title="Delete Complaint"
                          description="Are you sure you want to permanently delete this complaint?"
                          onConfirm={() => handleDelete(item.complaint_id)}
                          okText="Delete"
                          cancelText="Cancel"
                          okButtonProps={{ danger: true }}
                        >
                          <Button type="text" danger size="small" icon={<DeleteOutlined />} className="rounded-lg" />
                        </Popconfirm>
                      )}
                    </Space>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Spin>
      </Card>

      {/* 1. VIEW COMPLAINT DETAILS MODAL */}
      <Modal
        title={
          <div className="flex items-center justify-between pr-6">
            <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <FileTextOutlined className="text-[#047857]" />
              <span>Complaint Details</span>
            </div>
            {viewingComplaint && (
              <span className="font-mono text-xs px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {viewingComplaint.reference_number || `#CMP-${viewingComplaint.complaint_id}`}
              </span>
            )}
          </div>
        }
        open={isViewModalOpen}
        onCancel={() => {
          setIsViewModalOpen(false);
          setViewingComplaint(null);
        }}
        footer={
          <div className="flex items-center justify-between pt-2">
            <Button
              onClick={() => {
                setIsViewModalOpen(false);
                setViewingComplaint(null);
              }}
              className="rounded-xl"
            >
              Close
            </Button>
            {viewingComplaint && (
              <Button
                type="primary"
                icon={<MessageOutlined />}
                onClick={() => {
                  const target = viewingComplaint;
                  setIsViewModalOpen(false);
                  setViewingComplaint(null);
                  handleOpenResponse(target);
                }}
                className="btn-modern-primary !rounded-xl !border-0"
              >
                Respond to Customer
              </Button>
            )}
          </div>
        }
        width={650}
        destroyOnHidden
      >
        {viewingComplaint && (
          <div className="py-2 space-y-4">
            {/* Top Status & Meta Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                  Type
                </span>
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                  {getTypeLabel(viewingComplaint.complaint_type)}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                  Priority
                </span>
                <div>{getPriorityTag(viewingComplaint.priority)}</div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                  Status
                </span>
                <div>{getStatusBadge(viewingComplaint.status)}</div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                  Date Filed
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  {new Date(viewingComplaint.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Submitter Info */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Customer Information
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block">Name:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {viewingComplaint.name || 'Anonymous'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Email:</span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">
                    {viewingComplaint.email || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Phone:</span>
                  <span className="text-slate-800 dark:text-slate-200">
                    {viewingComplaint.phone_number || '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* Issue Description */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                {viewingComplaint.title}
              </h4>
              <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed mb-0">
                {viewingComplaint.description}
              </p>
            </div>

            {/* Preferred Resolution if provided */}
            {viewingComplaint.preferred_resolution && (
              <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-300">
                <span className="font-bold block mb-0.5">Desired Resolution Requested by Customer:</span>
                <span>{viewingComplaint.preferred_resolution}</span>
              </div>
            )}

            {/* Admin Response Section */}
            {viewingComplaint.admin_response && (
              <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border-2 border-emerald-500/30 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                  <span className="flex items-center gap-1">
                    <CheckCircleOutlined /> Management Resolution Response
                  </span>
                  {viewingComplaint.response_date && (
                    <span className="text-[11px] text-slate-400">
                      {new Date(viewingComplaint.response_date).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line mb-0 pt-1">
                  {viewingComplaint.admin_response}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* 2. RESPOND TO COMPLAINT MODAL */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <SendOutlined className="text-[#047857]" />
            <span>Send Resolution Response to Customer</span>
          </div>
        }
        open={isResponseModalOpen}
        onCancel={() => {
          setIsResponseModalOpen(false);
          setRespondingComplaint(null);
        }}
        footer={null}
        width={600}
        destroyOnHidden
      >
        {respondingComplaint && (
          <div className="py-2 space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
              Responding to: <strong className="text-slate-900 dark:text-white">{respondingComplaint.name}</strong> ({respondingComplaint.email}) regarding <strong>"{respondingComplaint.title}"</strong>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Resolution Status Update
              </label>
              <Select
                value={responseStatus}
                onChange={(val) => setResponseStatus(val)}
                className="w-full"
                options={[
                  { value: 'In Progress', label: 'In Progress - Issue under investigation' },
                  { value: 'Resolved', label: 'Resolved - Resolution provided' },
                  { value: 'Closed', label: 'Closed - Formally closed' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Official Response Message <span className="text-rose-500">*</span>
              </label>
              <Input.TextArea
                rows={6}
                value={responseMessage}
                onChange={(e) => setResponseMessage(e.target.value)}
                placeholder="Write a clear, empathetic resolution message. This will be visible on the customer's tracking portal and sent to their email..."
                className="input-modern"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={notifyCustomer}
                onChange={(e) => setNotifyCustomer(e.target.checked)}
                className="rounded border-slate-300 text-[#047857] focus:ring-[#10B981]"
              />
              <span>Notify customer via email ({respondingComplaint.email})</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                onClick={() => {
                  setIsResponseModalOpen(false);
                  setRespondingComplaint(null);
                }}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="primary"
                loading={sendingResponse}
                onClick={handleSendResponse}
                icon={<SendOutlined />}
                className="btn-modern-primary !rounded-xl !border-0"
              >
                Submit & Update Status
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* 3. EDIT STATUS / PRIORITY MODAL */}
      <Modal
        title={
          <div className="text-lg font-bold text-slate-900 dark:text-white">
            Update Complaint Status & Priority
          </div>
        }
        open={isEditModalOpen}
        onCancel={() => {
          setIsEditModalOpen(false);
          setEditingComplaint(null);
        }}
        footer={null}
        width={500}
        destroyOnHidden
      >
        {editingComplaint && (
          <div className="py-2 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Status
              </label>
              <Select
                value={editStatus}
                onChange={setEditStatus}
                className="w-full"
                options={[
                  { value: 'Pending', label: 'Pending' },
                  { value: 'In Progress', label: 'In Progress' },
                  { value: 'Resolved', label: 'Resolved' },
                  { value: 'Closed', label: 'Closed' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Priority
              </label>
              <Select
                value={editPriority}
                onChange={setEditPriority}
                className="w-full"
                options={[
                  { value: 'Low', label: 'Low' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'High', label: 'High' },
                  { value: 'Critical', label: 'Critical' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Resolution & Status Notes
              </label>
              <Input.TextArea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Notes on action taken (visible to customer if notified)..."
                className="input-modern"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={notifyCustomer}
                onChange={(e) => setNotifyCustomer(e.target.checked)}
                className="rounded border-slate-300 text-[#047857] focus:ring-[#10B981]"
              />
              <span>Notify customer via email ({editingComplaint.email})</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button onClick={() => setIsEditModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button
                type="primary"
                loading={savingEdit}
                onClick={handleSaveEdit}
                className="btn-modern-primary !rounded-xl !border-0"
              >
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ComplaintsManagementPage;
