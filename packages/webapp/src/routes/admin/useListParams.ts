import { useSearchParams } from 'react-router-dom';

export const PAGE_SIZE = 20;

/** Search, filter and page of a list. They live in the address, so a list can be shared and found again with "back". */
export const useListParams = () => {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const isFiltered = params.get('filter') === 'on';
  const page = Math.max(Number.parseInt(params.get('page') ?? '1', 10) || 1, 1);

  const update = (changes: Record<string, string>) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      // Another search or filter starts again from the first page
      Object.entries({ page: '', ...changes }).forEach(([name, value]) =>
        value ? next.set(name, value) : next.delete(name)
      );
      return next;
    });

  return {
    search,
    isFiltered,
    page,
    variables: { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE },
    setSearch: (value: string) => update({ search: value.trim() }),
    setIsFiltered: (value: boolean) => update({ filter: value ? 'on' : '' }),
    setPage: (value: number) => update({ page: value > 1 ? String(value) : '' }),
  };
};

export type ListParams = ReturnType<typeof useListParams>;
