export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  website_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Pin {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  image_url: string;
  image_path: string | null;
  category: string;
  tags: string[];
  destination_url: string | null;
  is_private: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Board {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  is_private: boolean;
  created_at: string;
  updated_at: string;
}
