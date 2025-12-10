// Simple mock API helper for template uploads used during local development
export type MockUploadResponse = {
  status: number;
  jobId?: string;
  template_id?: number;
};

// Simulates uploading template assets to a backend endpoint and returns a 202 + job id.
export async function mockUploadTemplate(formData: FormData, eventId?: string | number): Promise<MockUploadResponse> {
  const url = eventId ? `/api/events/${eventId}/templates` : `/api/templates`;

  try {
    const resp = await fetch(url, {
      method: 'POST',
      body: formData,
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken') || ''}`,
      },
    });

    const data = await resp.json().catch(() => ({}));
    return {
      status: resp.status,
      template_id: data.template_id || null,
      jobId: data.jobId || data.template_id?.toString() || null,
    };
  } catch (err) {
    // Network or CORS error — fall back to simulated response for local dev
    await new Promise((r) => setTimeout(r, 300));
    const fakeId = Math.floor(Math.random() * 1000) + 1;
    return { status: 202, template_id: fakeId, jobId: `job_fallback_${Date.now()}` };
  }
}

export default mockUploadTemplate;
