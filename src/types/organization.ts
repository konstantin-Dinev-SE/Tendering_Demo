export interface Organization {
  id: string;
  name: string;
  type: "economic_operator" | "contracting_authority" | "administrator";
  registrationNumber?: string;
  address?: string;
  email?: string;
  phone?: string;
  users?: OrganizationUser[];
  [key: string]: unknown;
}

export interface OrganizationUser {
  id: string;
  email: string;
  name: string;
  role: string;
}
