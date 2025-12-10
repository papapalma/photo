import React from 'react';
import useTemplateStatus from '../../hooks/useTemplateStatus';

interface TemplateStatusIndicatorProps {
  templateId: number;
  onReady?: (thumbUrl: string) => void;
  onFailed?: (errors: string[]) => void;
}

/**
 * Small component that polls a template's processing status and displays progress.
 * Calls onReady when thumbnail is available, onFailed if processing fails.
 */
export default function TemplateStatusIndicator({
  templateId,
  onReady,
  onFailed,
}: TemplateStatusIndicatorProps) {
  const { status, loading, error } = useTemplateStatus(templateId, true, 1000, 60);

  React.useEffect(() => {
    if (status?.status === 'ready' && status.thumb_url && onReady) {
      onReady(status.thumb_url);
    }
    if (status?.status === 'failed' && onFailed) {
      onFailed(status.errors || ['Processing failed']);
    }
  }, [status, onReady, onFailed]);

  if (error) {
    return (
      <div className="text-red-600 text-sm">
        Error: {error}
      </div>
    );
  }

  if (loading || !status) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
        <span>Processing template...</span>
      </div>
    );
  }

  switch (status.status) {
    case 'pending':
    case 'processing':
      return (
        <div className="flex items-center gap-2 text-sm text-blue-600">
          <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
          <span>Processing ({status.status})...</span>
        </div>
      );
    case 'ready':
      return (
        <div className="flex items-center gap-2 text-sm text-green-600">
          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <span>Ready</span>
          {status.thumb_url && (
            <img
              src={status.thumb_url}
              alt="Template thumbnail"
              className="h-8 w-8 object-cover rounded border"
            />
          )}
        </div>
      );
    case 'failed':
      return (
        <div className="text-sm text-red-600">
          <div className="flex items-center gap-2">
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <span>Processing failed</span>
          </div>
          {status.errors && status.errors.length > 0 && (
            <ul className="mt-1 ml-6 list-disc text-xs">
              {status.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      );
    default:
      return null;
  }
}
