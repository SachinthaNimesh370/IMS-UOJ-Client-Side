import api from '@/lib/api';
import { IssueRecord, StandardResponse } from '@/lib/types';

export const issueApi = {
  create: async (data: any): Promise<IssueRecord> => {
    const response = await api.post<StandardResponse<IssueRecord>>('/issue/new', data);
    return response.data.data;
  },

  returnItem: async (id: number): Promise<IssueRecord> => {
    const response = await api.put<StandardResponse<IssueRecord>>(`/issue/return/${id}`);
    return response.data.data;
  },

  getActiveByDept: async (deptId: number): Promise<IssueRecord[]> => {
    const response = await api.get<StandardResponse<IssueRecord[]>>(`/issue/active/department/${deptId}`);
    return response.data.data;
  },

  getAllByDept: async (deptId: number): Promise<IssueRecord[]> => {
    const response = await api.get<StandardResponse<IssueRecord[]>>(`/issue/all/department/${deptId}`);
    return response.data.data;
  }
};
