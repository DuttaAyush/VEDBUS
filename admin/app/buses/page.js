"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AdminShell from '@/components/layout/AdminShell';
import BusEditModal from '@/components/modals/BusEditModal';
import { apiData } from '@/lib/api';
import useResource from '@/lib/useResource';
import { DataTable, Notice, PageHeader, ResourceState, Stats } from '@/components/ui/AdminUI';
import { displayId, dateTime } from '@/lib/records';

export default function BusesPage() {
  const resource = useResource(useCallback(() => apiData('/api/admin/fleet'), []));
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [editBusId, setEditBusId] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('edit');
      if (q) setEditBusId(q);
    }
  }, []);

  const buses = Array.isArray(resource.data) ? resource.data : [];
  const filtered = buses.filter(bus => `${bus.plateNumber} ${bus.type}`.toLowerCase().includes(search.toLowerCase()));
  async function remove(bus) {
    if (!window.confirm(`Remove bus ${bus.plateNumber}?`)) return;
    try { await apiData(`/api/admin/fleet/${bus.id}`, { method:'DELETE' }); resource.reload(); } catch (error) { setMessage(error.message); }
  }
  return <AdminShell>
    <PageHeader title="Bus fleet" description="Manage only buses returned by the fleet service."><Link className="primary" href="/buses/new">Add bus</Link></PageHeader>
    {message && <Notice error>{message}</Notice>}
    <ResourceState resource={resource}>
      <Stats items={[["Total buses", buses.length], ["Active", buses.filter(b => b.status === 'Active').length], ["Maintenance", buses.filter(b => b.status === 'In_Maintenance').length], ["Retired", buses.filter(b => b.status === 'Retired').length]]} />
      <input className="portal-filter" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search registration or type" />
      <DataTable rows={filtered} empty="No buses are registered." columns={[{ label:'Registration', render:b=><button type="button" onClick={() => setEditBusId(b.id)} style={{ background:'none', border:'none', padding:0, cursor:'pointer', color:'inherit', font:'inherit', fontWeight:600 }}>{b.plateNumber}<small title={b.id}> · {displayId(b.id)}</small></button> }, { label:'Type', render:b=>b.type }, { label:'Seats', render:b=>b.totalSeats }, { label:'Status', render:b=>b.status || '—' }, { label:'Last serviced', render:b=>dateTime(b.lastServiced) }, { label:'Actions', render:b=><span className="portal-actions"><button type="button" onClick={() => setEditBusId(b.id)}>Edit</button><button onClick={() => remove(b)}>Delete</button></span> }]} />
    </ResourceState>
    <BusEditModal
      isOpen={Boolean(editBusId)}
      busId={editBusId}
      onClose={() => setEditBusId(null)}
      onUpdated={() => resource.reload()}
    />
  </AdminShell>;
}
