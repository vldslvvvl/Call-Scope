import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import { DashboardsList } from '../../components/dashboards/DashboardsList';
import { DashboardsHeader } from '../../components/dashboards/DashboardsHeader';
import { CreateDashboardModal } from '../../components/dashboards/CreateDashboardModal';
import { useDashboards } from '../../hooks/useDashboards';
import { useAuth } from '../../utils/AuthContext';
import { useAdminCompany } from '../../utils/AdminCompanyContext';
import Toast from '../../components/ui/Toast';
import ConfirmationModal from '../../components/modals/ConfirmationModal';

const styles = {
  container: {
    display: 'flex',
    height: '100vh',
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    overflow: 'hidden',
  },
};

export const DashboardsPage: React.FC = () => {
  const navigate = useNavigate();
  const { userData } = useAuth();
  const { selectedCompanyId: adminCompanyId, isAdminMode } = useAdminCompany();

  // Для суперадминов используем компанию из контекста, для остальных - из userData
  const effectiveCompanyId = isAdminMode && adminCompanyId
    ? parseInt(adminCompanyId, 10)
    : userData?.company_id;

  const { dashboards, isLoading, error, createDashboard, updateDashboard, deleteDashboard } = useDashboards({
    companyId: effectiveCompanyId,
  });

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingDashboard, setEditingDashboard] = useState<{ id: number; name: string } | null>(null);
  const [deletingDashboardId, setDeletingDashboardId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const handleCreateDashboard = () => {
    setEditingDashboard(null);
    setIsCreateModalOpen(true);
  };

  const handleEditDashboard = (id: number, name: string) => {
    setEditingDashboard({ id, name });
    setIsCreateModalOpen(true);
  };

  const handleSubmitDashboard = async (name: string) => {
    try {
      if (editingDashboard) {
        const success = await updateDashboard(editingDashboard.id, name);
        setToastMessage(success ? 'Дашборд переименован' : 'Ошибка при переименовании');
      } else {
        const newDashboard = await createDashboard(name);
        if (newDashboard) {
          setToastMessage('Дашборд создан');
          navigate(`/dashboards/${newDashboard.id}`);
        }
      }
      setIsCreateModalOpen(false);
    } catch {
      setToastMessage('Ошибка при сохранении');
    }
    setToastVisible(true);
  };

  const handleDeleteDashboard = (id: number) => {
    setDeletingDashboardId(id);
  };

  const confirmDeleteDashboard = async () => {
    if (deletingDashboardId === null) return;
    const success = await deleteDashboard(deletingDashboardId);
    setToastMessage(success ? 'Дашборд удален' : 'Ошибка при удалении');
    setToastVisible(true);
    setDeletingDashboardId(null);
  };

  const handleOpenDashboard = (id: number) => {
    navigate(`/dashboards/${id}`);
  };

  return (
    <div style={styles.container}>
      <Sidebar activeMenu="dashboards" />
      <div style={styles.content}>
        <div className="px-[10px] pt-[10px] bg-[#f9f9f9] min-h-screen flex flex-col">
          <DashboardsHeader onCreateDashboard={handleCreateDashboard} />
          {error && (
            <div className="mb-[12px] p-[12px] bg-[#FFF0F0] border border-[#FF4B55] rounded-[8px] text-[#FF4B55] text-[14px]">
              {error}
            </div>
          )}
          <DashboardsList
            dashboards={dashboards}
            isLoading={isLoading}
            onEdit={handleEditDashboard}
            onDelete={handleDeleteDashboard}
            onOpen={handleOpenDashboard}
          />
        </div>
      </div>

      <CreateDashboardModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleSubmitDashboard}
        initialName={editingDashboard?.name}
        isEditing={!!editingDashboard}
      />

      <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />

      <ConfirmationModal
        isOpen={deletingDashboardId !== null}
        onClose={() => setDeletingDashboardId(null)}
        onConfirm={confirmDeleteDashboard}
        title="Удаление дашборда"
        message="Вы уверены, что хотите удалить этот дашборд? Все виджеты будут удалены."
        confirmText="Удалить"
        cancelText="Отмена"
        type="delete"
      />
    </div>
  );
};
