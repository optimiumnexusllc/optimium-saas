import { useMutation, useQuery } from '@apollo/client/react';
import { Button } from '@optimium/webapp-core/components/buttons';
import { useToast } from '@optimium/webapp-core/toast/useToast';
import { reportError } from '@optimium/webapp-core/utils/reportError';
import { FormattedDate, FormattedMessage, useIntl } from 'react-intl';

import { contactMessagesQuery, setContactMessageHandledMutation } from '../admin.graphql';
import { ListPage } from '../components/listPage';
import { ListToolbar } from '../components/listToolbar';
import { useListParams } from '../useListParams';

export const MessagesPage = () => {
  const intl = useIntl();
  const { toast } = useToast();
  const list = useListParams();
  const { data, previousData, error, refetch } = useQuery(contactMessagesQuery, {
    variables: { ...list.variables, onlyNew: list.isFiltered },
    fetchPolicy: 'cache-and-network',
  });
  const [setHandled, { loading }] = useMutation(setContactMessageHandledMutation);

  const toggle = async (id: string, isHandled: boolean) => {
    try {
      await setHandled({ variables: { id, isHandled } });
      refetch().catch(reportError);
    } catch {
      toast({
        description: intl.formatMessage({
          defaultMessage: 'The message was not updated. Try again.',
          id: 'Admin / Message error',
        }),
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6">
      <ListToolbar
        list={list}
        filterLabel={<FormattedMessage defaultMessage="To handle only" id="Admin / To handle only" />}
      />
      <ListPage
        list={list}
        result={(data ?? previousData)?.contactMessages}
        hasError={!!error}
        onRetry={() => void refetch()}
        empty={
          <FormattedMessage
            defaultMessage="No message. Those sent with the contact form of the website arrive here."
            id="Admin / No message"
          />
        }
      >
        {(messages) => (
          <ul className="divide-y border-y">
            {messages.map((message) => (
              <li key={message.id} className="flex flex-wrap gap-x-8 gap-y-3 py-5">
                <div className="min-w-0 flex-1 basis-80 space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">{message.name}</span>
                    {message.company && <span className="text-muted-foreground">, {message.company}</span>}
                    <span className="block text-muted-foreground">
                      <FormattedDate value={message.createdAt} dateStyle="long" timeStyle="short" />
                    </span>
                  </p>
                  <p className="max-w-prose whitespace-pre-wrap break-words text-sm">{message.message}</p>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <Button asChild variant="outline" size="sm">
                    <a href={`mailto:${encodeURIComponent(message.email)}`}>
                      <FormattedMessage
                        defaultMessage="Write to {email}"
                        id="Admin / Answer message"
                        values={{ email: message.email }}
                      />
                    </a>
                  </Button>
                  <Button
                    variant={message.handledAt ? 'ghost' : 'default'}
                    size="sm"
                    disabled={loading}
                    onClick={() => void toggle(message.id, !message.handledAt)}
                  >
                    {message.handledAt ? (
                      <FormattedMessage defaultMessage="Mark as to handle" id="Admin / Reopen message" />
                    ) : (
                      <FormattedMessage defaultMessage="Mark as handled" id="Admin / Handle message" />
                    )}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </ListPage>
    </div>
  );
};

export default MessagesPage;
