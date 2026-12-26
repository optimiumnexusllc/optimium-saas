import { Link } from '@optimium/webapp-core/components/buttons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@optimium/webapp-core/components/ui/tooltip';
import { cn } from '@optimium/webapp-core/lib/utils';
import { useIntl } from 'react-intl';

import { HeaderLogoDarkIcon, HeaderLogoIcon, SignetIcon } from '../../../../../images/icons';

export type SidebarLogoProps = {
  isCollapsed: boolean;
  isDark: boolean;
  to: string;
  onLogoClick?: () => void;
};

export const SidebarLogo = ({ isCollapsed, isDark, to, onLogoClick }: SidebarLogoProps) => {
  const intl = useIntl();
  const LogoIcon = isDark ? HeaderLogoDarkIcon : HeaderLogoIcon;

  const ariaLabel = intl.formatMessage({
    id: 'Sidebar / Logo link aria label',
    defaultMessage: 'Go back home',
  });

  const tooltipLabel = intl.formatMessage({
    id: 'Sidebar / Logo tooltip',
    defaultMessage: 'Go to dashboard',
  });

  if (isCollapsed) {
    return (
      <Tooltip delayDuration={200}>
        <TooltipTrigger asChild>
          <Link
            to={to}
            onClick={onLogoClick}
            className="group flex items-center justify-center"
            aria-label={ariaLabel}
          >
            <div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg',
                'border border-border bg-background',
                'transition-all duration-200',
                'group-hover:border-muted-foreground/30 group-hover:bg-accent group-hover:shadow-sm',
                'group-active:scale-95'
              )}
            >
              <SignetIcon
                className="h-5 w-5 text-primary transition-transform duration-200 group-hover:scale-105"
              />
            </div>
          </Link>
        </TooltipTrigger>
        <TooltipContent side="right">{tooltipLabel}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Link
      to={to}
      onClick={onLogoClick}
      className="group flex items-center justify-center"
      aria-label={ariaLabel}
    >
      <div
        className={cn(
          'flex w-[120px] items-center justify-center',
          'transition-opacity duration-200',
          'group-hover:opacity-80'
        )}
      >
        <LogoIcon
          className="h-auto w-full"
          style={{ maxWidth: '100%' }}
          preserveAspectRatio="xMidYMid meet"
        />
      </div>
    </Link>
  );
};
