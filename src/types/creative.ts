export type MediaType = 'image' | 'video';
export type SourceType = 'upload' | 'link';

export interface ClientCreative {
  id: string;
  client_id: string;
  title: string;
  media_type: MediaType;
  source_type: SourceType;
  url: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateClientCreativeData {
  client_id: string;
  title: string;
  media_type: MediaType;
  source_type: SourceType;
  url: string;
  description?: string;
}
