export interface Squad {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface SquadMember {
  id: string;
  squad_id: string;
  user_id: string;
  created_at: string;
}

export interface SquadWithMembers extends Squad {
  members: {
    user_id: string;
    name: string;
    email: string;
  }[];
}

export interface CreateSquadData {
  name: string;
  description?: string;
  member_ids: string[];
}

export interface UpdateSquadData {
  name?: string;
  description?: string;
  member_ids?: string[];
}
