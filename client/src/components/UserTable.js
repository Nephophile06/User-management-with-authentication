import React, { useState, useMemo } from 'react';
import { Table, Button, Badge, OverlayTrigger, Tooltip, Form, InputGroup, Pagination, Modal, Alert, Row, Col } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { usersAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const UserTable = ({ users, onUsersUpdate }) => {
  const { user: currentUser } = useAuth();
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Search, Filter & Pagination states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showBlockWarningModal, setShowBlockWarningModal] = useState(false);

  // Filtered users calculation
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const name = u.name || '';
      const email = u.email || '';
      const matchesSearch =
        name.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        email.toLowerCase().includes(searchTerm.toLowerCase().trim());
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [users, searchTerm, statusFilter]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedUsers = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, validCurrentPage, pageSize]);

  // Selection handlers
  const isAllSelected =
    filteredUsers.length > 0 &&
    filteredUsers.every((u) => selectedUsers.includes(u.id));

  const handleSelectAll = (checked) => {
    if (checked) {
      const filteredIds = filteredUsers.map((u) => u.id);
      setSelectedUsers(Array.from(new Set([...selectedUsers, ...filteredIds])));
    } else {
      const filteredIdSet = new Set(filteredUsers.map((u) => u.id));
      setSelectedUsers(selectedUsers.filter((id) => !filteredIdSet.has(id)));
    }
  };

  const handleUserSelection = (userId, checked) => {
    if (checked) {
      setSelectedUsers([...selectedUsers, userId]);
    } else {
      setSelectedUsers(selectedUsers.filter((id) => id !== userId));
    }
  };

  const isSelfSelected = selectedUsers.includes(currentUser?.id);

  // Status check on selected users
  const selectedUserObjects = useMemo(() => {
    const selectedSet = new Set(selectedUsers);
    return users.filter((u) => selectedSet.has(u.id));
  }, [users, selectedUsers]);

  const hasActiveSelected = selectedUserObjects.some((u) => u.status === 'active');
  const hasBlockedSelected = selectedUserObjects.some((u) => u.status === 'blocked');

  // Block action
  const handleBlockClick = () => {
    if (selectedUsers.length === 0) {
      toast.warning('Please select users to block');
      return;
    }
    if (!hasActiveSelected) {
      toast.info('Selected user(s) are already blocked');
      return;
    }
    if (isSelfSelected && currentUser?.status === 'active') {
      setShowBlockWarningModal(true);
    } else {
      executeBlockUsers();
    }
  };

  const executeBlockUsers = async () => {
    const activeIdsToBlock = selectedUserObjects
      .filter((u) => u.status === 'active')
      .map((u) => u.id);

    if (activeIdsToBlock.length === 0) {
      toast.info('No active users to block');
      return;
    }

    setLoading(true);
    try {
      await usersAPI.blockUsers(activeIdsToBlock);
      toast.success(`${activeIdsToBlock.length} user(s) blocked successfully`);
      setSelectedUsers([]);
      setShowBlockWarningModal(false);
      onUsersUpdate();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to block users');
    } finally {
      setLoading(false);
    }
  };

  // Unblock action
  const handleUnblockUsers = async () => {
    if (selectedUsers.length === 0) {
      toast.warning('Please select users to unblock');
      return;
    }
    if (!hasBlockedSelected) {
      toast.info('Selected user(s) are already active');
      return;
    }

    const blockedIdsToUnblock = selectedUserObjects
      .filter((u) => u.status === 'blocked')
      .map((u) => u.id);

    setLoading(true);
    try {
      await usersAPI.unblockUsers(blockedIdsToUnblock);
      toast.success(`${blockedIdsToUnblock.length} user(s) unblocked successfully`);
      setSelectedUsers([]);
      onUsersUpdate();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to unblock users');
    } finally {
      setLoading(false);
    }
  };

  // Delete action (opens custom modal)
  const handleDeleteClick = () => {
    if (selectedUsers.length === 0) {
      toast.warning('Please select users to delete');
      return;
    }
    setShowDeleteModal(true);
  };

  const executeDeleteUsers = async () => {
    setLoading(true);
    try {
      await usersAPI.deleteUsers(selectedUsers);
      toast.success('Users deleted successfully');
      setSelectedUsers([]);
      setShowDeleteModal(false);
      onUsersUpdate();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete users');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  return (
    <div>
      {/* Search, Filter & Action Toolbar */}
      <Row className="mb-4 g-2 align-items-center">
        <Col md={5} sm={12}>
          <InputGroup className="custom-input-group">
            <InputGroup.Text className="bg-white px-3">
              <i className="bi bi-search text-muted"></i>
            </InputGroup.Text>
            <Form.Control
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="custom-form-control"
            />
            {searchTerm && (
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </InputGroup>
        </Col>

        <Col md="auto" sm={6}>
          <Form.Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
              e.target.blur();
            }}
            className="custom-form-select status-select-box"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="blocked">Blocked Only</option>
          </Form.Select>
        </Col>

        <Col className="d-flex justify-content-md-end justify-content-start gap-2 flex-wrap">
          <OverlayTrigger
            placement="top"
            overlay={
              <Tooltip id="tooltip-block">
                {selectedUsers.length === 0
                  ? 'Select users to block'
                  : !hasActiveSelected
                  ? 'Selected user(s) are already blocked'
                  : 'Block selected active user(s)'}
              </Tooltip>
            }
          >
            <span className="d-inline-block">
              <Button
                variant="warning"
                onClick={handleBlockClick}
                disabled={loading || selectedUsers.length === 0 || !hasActiveSelected}
                className="btn-custom"
              >
                Block ({selectedUsers.length})
              </Button>
            </span>
          </OverlayTrigger>

          <OverlayTrigger
            placement="top"
            overlay={
              <Tooltip id="tooltip-unblock">
                {selectedUsers.length === 0
                  ? 'Select users to unblock'
                  : !hasBlockedSelected
                  ? 'Selected user(s) are already active'
                  : 'Unblock selected user(s)'}
              </Tooltip>
            }
          >
            <span className="d-inline-block">
              <Button
                variant="success"
                onClick={handleUnblockUsers}
                disabled={loading || selectedUsers.length === 0 || !hasBlockedSelected}
                className="btn-custom"
              >
                <i className="bi bi-unlock"></i> Unblock
              </Button>
            </span>
          </OverlayTrigger>

          <OverlayTrigger
            placement="top"
            overlay={<Tooltip id="tooltip-delete">Delete selected users</Tooltip>}
          >
            <span className="d-inline-block">
              <Button
                variant="danger"
                onClick={handleDeleteClick}
                disabled={loading || selectedUsers.length === 0}
                className="btn-custom"
              >
                <i className="bi bi-trash"></i> Delete
              </Button>
            </span>
          </OverlayTrigger>
        </Col>
      </Row>

      {/* User Table */}
      <Table striped bordered hover responsive className="user-table">
        <thead>
          <tr>
            <th style={{ width: '40px' }}>
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={(e) => handleSelectAll(e.target.checked)}
                className="form-check-input"
              />
            </th>
            <th>Name</th>
            <th>Email</th>
            <th>Status</th>
            <th>Last Login</th>
            <th>Registration Time</th>
          </tr>
        </thead>
        <tbody>
          {paginatedUsers.map((user) => {
            const isSelf = user.id === currentUser?.id;
            const isSelected = selectedUsers.includes(user.id);
            return (
              <tr key={user.id} className={isSelected ? 'table-active' : ''}>
                <td>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => handleUserSelection(user.id, e.target.checked)}
                    className="form-check-input"
                  />
                </td>
                <td>
                  <span className="user-name-text">{user.name}</span>
                  {isSelf && (
                    <Badge bg="primary" className="ms-2">
                      You
                    </Badge>
                  )}
                </td>
                <td>{user.email}</td>
                <td>
                  <Badge
                    bg={user.status === 'active' ? 'success' : 'danger'}
                    className="status-badge status-transition"
                  >
                    {user.status}
                  </Badge>
                </td>
                <td>{formatDate(user.last_login)}</td>
                <td>{formatDate(user.registration_time)}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      {/* Empty States */}
      {filteredUsers.length === 0 && (
        <div className="text-center text-muted py-4">
          {searchTerm || statusFilter !== 'all'
            ? 'No users match your search/filter criteria.'
            : 'No users found.'}
        </div>
      )}

      {/* Pagination Footer */}
      {filteredUsers.length > 0 && (
        <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <small className="text-muted">
              Showing {(validCurrentPage - 1) * pageSize + 1} to{' '}
              {Math.min(validCurrentPage * pageSize, filteredUsers.length)} of {filteredUsers.length} user(s)
              {filteredUsers.length !== users.length && ` (filtered from ${users.length} total)`}
            </small>
            <Form.Select
              size="sm"
              style={{ width: 'auto' }}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={5}>5 / page</option>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
            </Form.Select>
          </div>

          {totalPages > 1 && (
            <Pagination className="mb-0">
              <Pagination.Prev
                disabled={validCurrentPage === 1}
                onClick={() => setCurrentPage(validCurrentPage - 1)}
              />
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <Pagination.Item
                  key={page}
                  active={page === validCurrentPage}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </Pagination.Item>
              ))}
              <Pagination.Next
                disabled={validCurrentPage === totalPages}
                onClick={() => setCurrentPage(validCurrentPage + 1)}
              />
            </Pagination>
          )}
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      <Modal
        show={showDeleteModal}
        onHide={() => {
          if (!loading) {
            setShowDeleteModal(false);
            setSelectedUsers([]);
          }
        }}
        centered
      >
        <Modal.Header closeButton={!loading}>
          <Modal.Title className="text-danger d-flex align-items-center gap-2">
            <i className="bi bi-trash3-fill"></i> Confirm Deletion
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-2">
            Are you sure you want to permanently delete <strong>{selectedUsers.length}</strong> user(s)?
          </p>
          <p className="text-muted small mb-0">This action cannot be undone.</p>
          {isSelfSelected && (
            <Alert variant="danger" className="mt-3 mb-0">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              <strong>Warning:</strong> You have selected your own account ({currentUser?.email}). 
              If you delete it, your account will be removed and you will be logged out immediately.
            </Alert>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => {
              setShowDeleteModal(false);
              setSelectedUsers([]);
            }}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={executeDeleteUsers}
            disabled={loading}
          >
            {loading ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Self-Block Warning Modal */}
      <Modal
        show={showBlockWarningModal}
        onHide={() => {
          if (!loading) {
            setShowBlockWarningModal(false);
            setSelectedUsers([]);
          }
        }}
        centered
      >
        <Modal.Header closeButton={!loading}>
          <Modal.Title className="text-warning d-flex align-items-center gap-2">
            <i className="bi bi-shield-exclamation"></i> Self-Block Warning
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Alert variant="warning" className="mb-0">
            <i className="bi bi-exclamation-circle-fill me-2"></i>
            <strong>You have selected your own account!</strong>
            <p className="mt-2 mb-0">
              If you block yourself, your current session will be terminated and you will be logged out immediately. You will not be able to log back in until an active user unblocks you.
            </p>
          </Alert>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => {
              setShowBlockWarningModal(false);
              setSelectedUsers([]);
            }}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="warning"
            onClick={executeBlockUsers}
            disabled={loading}
          >
            {loading ? 'Blocking...' : 'Yes, Block Anyway'}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default UserTable;
