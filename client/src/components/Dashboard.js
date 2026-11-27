import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Spinner, Modal, Form, Tabs, Tab } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { usersAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import UserTable from './UserTable';

const Dashboard = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Profile modal states
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();

  const fetchUsers = async () => {
    try {
      const response = await usersAPI.getUsers();
      setUsers(response.users || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    }
  };

  useEffect(() => {
    fetchUsers().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user?.name) {
      setProfileName(user.name);
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
    toast.success('Users refreshed');
  };

  const handleUsersUpdate = () => {
    fetchUsers();
  };

  // Profile name update handler
  const isNameChanged =
    profileName.trim().length > 0 &&
    profileName.trim() !== (user?.name || '').trim();

  const handleCloseProfileModal = () => {
    setShowProfileModal(false);
    setProfileName(user?.name || '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    const trimmedName = profileName.trim();
    if (!trimmedName) {
      toast.warning('Name cannot be empty');
      return;
    }
    if (!isNameChanged) {
      toast.info('No changes made to your name');
      return;
    }

    setUpdatingProfile(true);
    try {
      const res = await usersAPI.updateProfile(trimmedName);
      updateUser({ name: res.user.name });
      toast.success('Profile updated successfully!');
      handleCloseProfileModal();
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setUpdatingProfile(false);
    }
  };

  // Password change handler
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.warning('New password must be at least 6 characters long');
      return;
    }
    if (currentPassword === newPassword) {
      toast.warning('New password cannot be the same as your current password');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.warning('New passwords do not match');
      return;
    }

    setChangingPassword(true);
    try {
      await usersAPI.changePassword(currentPassword, newPassword);
      toast.success('Password changed successfully!');
      handleCloseProfileModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </Container>
    );
  }

  return (
    <div className="dashboard-container">
      <Container>
        {/* Header */}
        <Row className="mb-4">
          <Col>
            <div className="dashboard-header">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                <div>
                  <h1 className="dashboard-title">User Management Dashboard</h1>
                  <p className="dashboard-subtitle mb-0">
                    Welcome, {user?.name}!
                  </p>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <Button
                    variant="outline-primary"
                    onClick={() => setShowProfileModal(true)}
                    className="btn-custom d-flex align-items-center gap-1"
                  >
                    <i className="bi bi-person-gear"></i> Profile & Security
                  </Button>
                  <Button
                    variant="outline-secondary"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="btn-custom"
                  >
                    {refreshing ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-2" />
                        Refreshing...
                      </>
                    ) : (
                      'Refresh'
                    )}
                  </Button>
                  <Button variant="outline-danger" onClick={handleLogout} className="btn-custom">
                    Logout
                  </Button>
                </div>
              </div>
            </div>
          </Col>
        </Row>

        {/* Main Content */}
        <Row>
          <Col>
            <Card className="user-table-card">
              <Card.Header className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Users ({users.length})</h5>
              </Card.Header>
              <Card.Body>
                <UserTable users={users} onUsersUpdate={handleUsersUpdate} />
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* Profile & Security Modal */}
      <Modal show={showProfileModal} onHide={handleCloseProfileModal} centered>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2">
            <i className="bi bi-person-circle"></i> Profile & Security
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Tabs defaultActiveKey="profile" className="mb-3">
            {/* Edit Profile Tab */}
            <Tab eventKey="profile" title="Edit Profile">
              <Form onSubmit={handleUpdateProfile}>
                <Form.Group className="mb-3">
                  <Form.Label>Email Address</Form.Label>
                  <Form.Control type="email" value={user?.email || ''} disabled />
                  <Form.Text className="text-muted">Email address cannot be changed.</Form.Text>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Full Name</Form.Label>
                  <Form.Control
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    required
                    placeholder="Enter your name"
                  />
                  {!isNameChanged && (
                    <Form.Text className="text-muted">
                      Type a new name to enable the save button.
                    </Form.Text>
                  )}
                </Form.Group>

                <div className="d-flex justify-content-end gap-2">
                  <Button variant="secondary" onClick={handleCloseProfileModal}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={updatingProfile || !isNameChanged}>
                    {updatingProfile ? 'Saving...' : 'Save Name'}
                  </Button>
                </div>
              </Form>
            </Tab>

            {/* Change Password Tab */}
            <Tab eventKey="password" title="Change Password">
              <Form onSubmit={handleChangePassword}>
                <Form.Group className="mb-3">
                  <Form.Label>Current Password</Form.Label>
                  <Form.Control
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="Enter current password"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>New Password</Form.Label>
                  <Form.Control
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Enter new password (min. 6 characters)"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Confirm New Password</Form.Label>
                  <Form.Control
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Re-enter new password"
                  />
                </Form.Group>

                <div className="d-flex justify-content-end gap-2">
                  <Button variant="secondary" onClick={handleCloseProfileModal}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={
                      changingPassword ||
                      !currentPassword ||
                      !newPassword ||
                      !confirmPassword ||
                      newPassword.length < 6 ||
                      newPassword !== confirmPassword ||
                      currentPassword === newPassword
                    }
                  >
                    {changingPassword ? 'Updating...' : 'Change Password'}
                  </Button>
                </div>
              </Form>
            </Tab>
          </Tabs>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default Dashboard;
