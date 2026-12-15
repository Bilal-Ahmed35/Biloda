export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  hasMore: boolean;
  total?: number;
}

export interface AsyncState<T> {
  data: T;
  isLoading: boolean;
  error: string | null;
}
