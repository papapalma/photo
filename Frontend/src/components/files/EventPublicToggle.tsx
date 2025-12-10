import React, { useState } from 'react';
import { Button } from '../ui/button';
import { eventsAPI } from '../../services/api';
import { toast } from 'sonner';

export default function EventPublicToggle({ eventId, availableEvents, fetchEvents }: { eventId: string | number; availableEvents: any[]; fetchEvents: () => Promise<any> }) {
  const [loading, setLoading] = useState(false);

  const ev = (availableEvents || []).find((e: any) => String(e.id) === String(eventId));
  const isPublic = !!ev?.is_public || !!ev?.public || !!ev?.isPublic;

  const toggle = async () => {
    try {
      setLoading(true);
      const payload = { is_public: isPublic ? 0 : 1 };
      await eventsAPI.updateEvent(eventId, payload);
      toast.success(`Event ${isPublic ? 'made private' : 'made public'}`);
      // refresh events
      try { await fetchEvents(); } catch {}
    } catch (err: any) {
      console.error('Failed to toggle event public', err);
      toast.error(err?.response?.data?.message || 'Failed to update event visibility');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button size="sm" variant={isPublic ? 'secondary' : 'outline'} onClick={toggle} disabled={loading} className="rounded-xl">
      {isPublic ? 'Public' : 'Make public'}
    </Button>
  );
}
