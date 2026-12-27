import { Button } from '@optimium/webapp-core/components/buttons';
import { Label } from '@optimium/webapp-core/components/ui/label';
import { Input } from '@optimium/webapp-core/components/ui/input';
import { Switch } from '@optimium/webapp-core/components/ui/switch';
import { FormEvent, ReactNode, useId } from 'react';
import { FormattedMessage } from 'react-intl';

import type { ListParams } from '../useListParams';

type ListToolbarProps = {
  list: ListParams;
  filterLabel: ReactNode;
  /** No search field without it */
  searchLabel?: string;
};

export const ListToolbar = ({ list, filterLabel, searchLabel }: ListToolbarProps) => {
  const filterId = useId();

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    list.setSearch(String(new FormData(event.currentTarget).get('search') ?? ''));
  };

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      {searchLabel && (
        // The key puts back the text of the address when the person goes back
        <form key={list.search} role="search" onSubmit={search} className="flex w-full min-w-0 gap-2 sm:w-auto sm:max-w-md sm:flex-1">
          <Input name="search" type="search" aria-label={searchLabel} placeholder={searchLabel} defaultValue={list.search} />
          <Button type="submit" variant="outline">
            <FormattedMessage defaultMessage="Search" id="Admin / Search" />
          </Button>
        </form>
      )}
      <div className="flex items-center gap-2">
        <Switch id={filterId} checked={list.isFiltered} onCheckedChange={list.setIsFiltered} />
        <Label htmlFor={filterId}>{filterLabel}</Label>
      </div>
    </div>
  );
};
