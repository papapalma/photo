export interface Event {
  id: number | string;
  name: string;
  description?: string | null;
  start_at?: string | null;
  end_at?: string | null;
  is_active?: boolean;
  metadata?: any;
  created_at?: string;
  updated_at?: string;
}

export interface Template {
  id: number | string;
  name?: string;
  layout?: string;
  status?: 'pending' | 'processing' | 'ready' | 'failed' | string;
  thumbnail?: string | null;
  thumb_url?: string | null;
  thumbnail_url?: string | null;
  original_path?: string | null;
  config_json?: any;
  assets?: any;
  created_at?: string;
  updated_at?: string;
}

export default {};
