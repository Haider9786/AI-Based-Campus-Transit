import { useEffect, useState } from 'react';
import { client } from '../api';

interface Bus {
  _id: string;
  code: string;
  numberPlate: string;
  model: string;
  capacity: number;
  status: string;
  mileageKm: number;
}

export function useBuses() {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBuses = async () => {
    try {
      setLoading(true);
      // For student - get routes which includes bus info
      const data = await client('/student/routes');
      if (data.success) {
        setBuses(data.route ? [data.route] : []);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuses();
  }, []);

  return { buses, loading, error, refresh: fetchBuses };
}
