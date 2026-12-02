import React, { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { SpinnerPage } from '../ui';
import { useCatalogue3T } from './catalogue3I18n';

const BASE = '/dashboard/orders/catalogue3';

/** Legacy route — unified layer 2 lives on SubServicesPage at /service/:serviceId */
export default function SoloVariantsPage() {
  const navigate = useNavigate();
  const tx = useCatalogue3T();
  const { serviceId } = useParams();
  const location = useLocation();

  useEffect(() => {
    navigate(`${BASE}/service/${serviceId}`, {
      replace: true,
      state: location.state,
    });
  }, [serviceId, navigate, location.state]);

  return <SpinnerPage label={tx('loadingService')} />;
}
