import React, { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { toast } from 'sonner';
import { useEventsContext } from '../../contexts/EventsContext';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (event: any) => void;
};

export default function AddEventModal({ isOpen, onClose, onCreated }: Props) {
  const [name, setName] = useState('');
  const [makePublic, setMakePublic] = useState<boolean>(false);

  // Hooks must be called unconditionally and in the same order on every render.
  // Ensure `useEventsContext` is called before any early returns.
  const events = useEventsContext();

  if (!isOpen) return null;

  const handleCreate = async () => {
    if (!name.trim()) return toast.error('Please enter an event name');
    try {
      const payload: any = { name: name.trim() };
      if (makePublic) payload.is_public = 1;
      const created = await events.createEvent(payload);
      toast.success('Event created');
      onCreated?.(created);
      onClose();
    } catch (err: any) {
      console.error('Failed to create event', err);
      toast.error(err?.response?.data?.message || 'Failed to create event');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 z-40" onClick={onClose} />
      <Card className="z-50 w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold mb-4">Create Event</h3>
        <div className="mb-4">
          <Label className="text-sm">Event Name</Label>
          <input className="w-full mt-1 px-3 py-2 border rounded" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="mb-4 flex items-center gap-2">
          <input id="make-public" type="checkbox" checked={makePublic} onChange={(e) => setMakePublic(e.target.checked)} className="rounded" />
          <label htmlFor="make-public" className="text-sm">Make event public</label>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleCreate}>Create</Button>
        </div>
      </Card>
    </div>
  );
}
