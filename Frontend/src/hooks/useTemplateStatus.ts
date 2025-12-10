import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

interface TemplateStatus {
  id: number;
  status: 'pending' | 'processing' | 'ready' | 'failed';
  name?: string;
  thumb_url?: string;
  errors?: string[];
  created_at?: string;
}

interface UseTemplateStatusResult {
  status: TemplateStatus | null;
  loading: boolean;
  error: string | null;
  stopPolling: () => void;
}

/**
 * Hook to poll template processing status until ready or failed.
 * Automatically stops polling when status is terminal (ready/failed) or component unmounts.
 * 
 * @param templateId - The template ID to poll for status
 * @param enabled - Whether polling is active (default: true)
 * @param intervalMs - Polling interval in milliseconds (default: 1000)
 * @param maxPolls - Maximum number of polls before stopping (default: 60)
 */
export default function useTemplateStatus(
  templateId: number | null,
  enabled = true,
  intervalMs = 1000,
  maxPolls = 60
): UseTemplateStatusResult {
  const [status, setStatus] = useState<TemplateStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollCountRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);

  const stopPolling = () => {
    stoppedRef.current = true;
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    if (!templateId || !enabled) {
      stopPolling();
      return;
    }

    stoppedRef.current = false;
    pollCountRef.current = 0;
    setLoading(true);
    setError(null);

    const poll = async () => {
      if (stoppedRef.current) return;
      
      pollCountRef.current += 1;
      
      try {
        const response = await axios.get<TemplateStatus>(
          `/api/templates/${templateId}/status`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('authToken') || ''}`,
            },
          }
        );
        
        const newStatus = response.data;
        setStatus(newStatus);
        setError(null);

        // Stop polling if status is terminal or max polls reached
        if (
          newStatus.status === 'ready' ||
          newStatus.status === 'failed' ||
          pollCountRef.current >= maxPolls
        ) {
          setLoading(false);
          stopPolling();
          return;
        }

        // Schedule next poll with exponential backoff (cap at 5s)
        const nextInterval = Math.min(intervalMs * Math.pow(1.2, pollCountRef.current - 1), 5000);
        timeoutRef.current = window.setTimeout(poll, nextInterval);
      } catch (err) {
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message || err.message
          : 'Failed to fetch template status';
        setError(message);
        setLoading(false);
        stopPolling();
      }
    };

    poll();

    return () => {
      stopPolling();
    };
  }, [templateId, enabled, intervalMs, maxPolls]);

  return { status, loading, error, stopPolling };
}
