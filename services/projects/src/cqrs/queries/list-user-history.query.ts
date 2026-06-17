export type ListUserHistoryQuery = {
  userId: string;
  page: number;
  limit: number;
  status?: string;
  projectId?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
};
