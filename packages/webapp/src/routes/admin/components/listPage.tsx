import { Button } from '@optimium/webapp-core/components/buttons';
import { EmptyState } from '@optimium/webapp-core/components/emptyState';
import { Skeleton } from '@optimium/webapp-core/components/ui/skeleton';
import { ReactNode, useEffect } from 'react';
import { FormattedMessage } from 'react-intl';

import { ListParams, PAGE_SIZE } from '../useListParams';
import { LoadError } from './loadError';

type ListPageProps<Item> = {
  list: ListParams;
  result?: { total: number; items: Item[] } | null;
  hasError: boolean;
  onRetry: () => void;
  empty: ReactNode;
  children: (items: Item[]) => ReactNode;
};

/** The states of a list: loading, failure, empty, and the items with their pages. */
export const ListPage = <Item,>({ list, result, hasError, onRetry, empty, children }: ListPageProps<Item>) => {
  const pageCount = Math.max(Math.ceil((result?.total ?? 0) / PAGE_SIZE), 1);
  // The only item of the last page has just left the list
  const isPastTheEnd = !!result && list.page > pageCount;
  useEffect(() => {
    if (isPastTheEnd) list.setPage(pageCount);
  }, [isPastTheEnd, list, pageCount]);

  if (hasError) return <LoadError onRetry={onRetry} />;
  if (!result || isPastTheEnd) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="space-y-4">
      {result.items.length > 0 ? children(result.items) : <EmptyState>{empty}</EmptyState>}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p aria-live="polite">
          <FormattedMessage
            defaultMessage="{total, plural, =0 {No result} one {# result} other {# results}}"
            id="Admin / Result count"
            values={{ total: result.total }}
          />
        </p>
        {(pageCount > 1 || list.page > 1) && (
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" disabled={list.page <= 1} onClick={() => list.setPage(list.page - 1)}>
              <FormattedMessage defaultMessage="Previous" id="Admin / Previous page" />
            </Button>
            <FormattedMessage
              defaultMessage="Page {page} of {pageCount}"
              id="Admin / Page number"
              values={{ page: list.page, pageCount }}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={list.page >= pageCount}
              onClick={() => list.setPage(list.page + 1)}
            >
              <FormattedMessage defaultMessage="Next" id="Admin / Next page" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
