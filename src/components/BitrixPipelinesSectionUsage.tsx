import React from 'react';
import BitrixPipelinesSection from './BitrixPipelinesSection';

// Пример использования компонента в родительском компоненте IntegrationSettings
const BitrixPipelinesSectionUsage: React.FC<{
  integrationId: string;
  integrationType: string;
}> = ({ integrationId, integrationType }) => {
  return (
    <div>
      {/* Часть настроек интеграции */}
      
      {/* Нужно вставить этот компонент в нужное место в IntegrationSettings.tsx */}
      {integrationType === 'bitrix24' && (
        <BitrixPipelinesSection
          integrationId={integrationId}
          isVisible={integrationType === 'bitrix24'}
        />
      )}
    </div>
  );
};

export default BitrixPipelinesSectionUsage; 