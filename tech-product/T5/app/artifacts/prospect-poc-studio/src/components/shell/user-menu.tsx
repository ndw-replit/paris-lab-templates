import { useState } from 'react';
import { Mail, RotateCcw } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PersonAvatar } from '@/components/common/person-chip';
import { emailFor } from '@/config/branding';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { resetWorkspace } from '@/store/actions';
import { personById } from '@/store/selectors';
import { useAppState } from '@/store/store';

export function UserMenu() {
  const { currentPerson } = useAppState();
  const { t } = useI18n();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  const me = personById(currentPerson);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" data-testid="button-user-menu" className="rounded-full ring-offset-2 ring-offset-background transition-shadow hover:ring-2 hover:ring-primary/20">
            <PersonAvatar id={currentPerson} size="md" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[260px]">
          <div className="px-2.5 py-2">
            <div className="text-[13px] font-semibold" data-testid="text-user-name">{me.firstName} {me.lastName}</div>
            <div className="text-[11.5px] text-muted-foreground">{t(`role.${me.role}`)}</div>
            <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted-foreground" data-testid="text-user-email">
              <Mail className="h-3 w-3" />{emailFor(me.firstName, me.lastName)}
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setConfirm(true)} data-testid="menu-reset-workspace" className="gap-2 text-[12.5px]">
            <RotateCcw className="h-3.5 w-3.5" />{t('reset.action')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('reset.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-reset">{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-reset"
              onClick={() => {
                resetWorkspace();
                toast({ title: t('toast.reset'), description: t('toast.resetBody') });
              }}
            >
              {t('reset.action')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
