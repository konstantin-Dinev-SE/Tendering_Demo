export interface CPVCode {
  code: string;
  name: string;
  description?: string;
  parentCode?: string;
  children?: CPVCode[];
}

export interface ProcedureType {
  id: string;
  name: string;
  description?: string;
}

export interface DocumentType {
  id: string;
  name: string;
  description?: string;
}
