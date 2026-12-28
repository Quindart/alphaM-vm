import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@/entities/session';
import { getRoadmap, listWorkflows, type PhaseKey } from '@/entities/workflow';
import { ToggleWorkflowButton, WorkflowForm } from '@/features/edit-workflow';
import { FeedbackForm } from '@/features/send-feedback';
import { AccountMenu } from '@/features/sign-out';
import { messageOf } from '@/shared/api';
import { isMotionOff, usePolling } from '@/shared/lib';
import { Dialog, Icon, IconButton, tip } from '@/shared/ui';
import { FeedbackList } from '@/widgets/feedback-list';
import { FeedbackRun } from '@/widgets/feedback-run';
import { PageHeader } from '@/widgets/page-header';
import { PhaseDetails } from '@/widgets/phase-details';
import { UserList } from '@/widgets/user-list';
import { WorkflowCanvas } from '@/widgets/workflow-canvas';
import { WorkflowGuide } from '@/widgets/workflow-guide';
import { WorkflowList } from '@/widgets/workflow-list';
import { WorkflowTabs } from '@/widgets/workflow-tabs';

interface Props {
  user: User;
  onSignedOut(): void;
}

type OpenDialog = { name: 'settings'; id: number; fromList: boolean } | { name: 'feedback' | 'create' | 'guide' | 'manage' | 'users' } | null;

const LEAVE_QUESTION = 'Bạn có thay đổi chưa lưu. Bỏ thay đổi?';

function useLeaveGuard() {
  const dirty = useRef(false);
  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const leave = (action: () => void) => {
    if (dirty.current && !window.confirm(LEAVE_QUESTION)) return;
    dirty.current = false;
    action();
  };
  return { setDirty, leave };
}

export function HomePage({ user, onSignedOut }: Props) {
  const [version, setVersion] = useState(0);
  const [chosenId, setChosenId] = useState<number | null>(null);
  const { data: workflows, error } = usePolling(listWorkflows, messageOf, version);
  const selected = workflows?.find(({ id }) => id === chosenId) ?? workflows?.[0];
  const [phase, setPhase] = useState<PhaseKey | null>(null);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [notice, setNotice] = useState('');
  const details = useLeaveGuard();
  const form = useLeaveGuard();
  const refresh = () => setVersion((count) => count + 1);
  const settings = dialog?.name === 'settings' ? dialog : null;
  const edited = workflows?.find(({ id }) => id === settings?.id);
  const leaveSettings = () => setDialog(settings?.fromList ? { name: 'manage' } : null);

  function show(id: number | undefined) {
    if (id === undefined || id === selected?.id) return;
    details.leave(() => {
      setChosenId(id);
      setPhase(null);
    });
  }

  function open(next: OpenDialog) {
    setNotice('');
    setDialog(next);
  }

  function finish(id: number | undefined) {
    form.setDirty(false);
    setDialog(null);
    show(id);
    refresh();
  }

  function saved(id: number) {
    if (!settings?.fromList) return finish(id);
    form.setDirty(false);
    leaveSettings();
    refresh();
  }

  return (
    <>
      <PageHeader>
        <WorkflowTabs workflows={workflows ?? []} selectedId={selected?.id} onSelect={show} />
        <button type="button" className="btn" onClick={() => open({ name: 'guide' })} {...tip('Cách dùng workflow và ý nghĩa từng bước')}>
          Hướng dẫn
        </button>
        {user.isAdmin && (
          <button type="button" className="btn" onClick={() => open({ name: 'create' })} {...tip('Tạo workflow mới với channel Slack và Hermes riêng')}>
            <Icon name="plus" />
            Tạo workflow
          </button>
        )}
        <button type="button" className="btn primary" onClick={() => open({ name: 'feedback' })} {...tip('Báo lỗi hoặc đề xuất cải tiến cho app', 'left')}>
          <Icon name="send" />
          Gửi góp ý
        </button>
        {user.isAdmin && (
          <>
            <IconButton icon="list" label="Quản lý workflow" hint="Xem, sửa, bật hoặc tắt mọi workflow" side="left" onClick={() => open({ name: 'manage' })} />
            <IconButton
              icon="settings"
              label="Cài đặt workflow"
              hint="Đổi tên, thay key, tắt hoặc bật workflow đang xem"
              side="left"
              onClick={() => selected && open({ name: 'settings', id: selected.id, fromList: false })}
            />
          </>
        )}
        {user.isAdmin && (
          <IconButton icon="people" label="Quản lý người dùng" hint="Xem người đã đăng nhập, khoá hoặc mở khoá tài khoản" side="left" onClick={() => open({ name: 'users' })} />
        )}
        <AccountMenu email={user.email} onSignedOut={onSignedOut} />
      </PageHeader>
      <main>
        {notice && <p className="notice" role="status">{notice}</p>}
        {selected?.error && <p className="notice error" role="alert">{selected.error}</p>}
        {selected ? (
          <WorkflowView
            key={selected.id}
            version={version}
            phase={phase}
            workflow={selected}
            isAdmin={user.isAdmin}
            onSelect={(next) => next !== phase && details.leave(() => setPhase(next))}
            onDirtyChange={details.setDirty}
            onSaved={refresh}
          />
        ) : (
          <p className={error ? 'notice error' : 'notice'} role={error ? 'alert' : 'status'}>{error || 'Đang tải…'}</p>
        )}
      </main>
      {dialog?.name === 'guide' && (
        <Dialog title="Hướng dẫn sử dụng workflow" onClose={() => setDialog(null)}>
          <WorkflowGuide isAdmin={user.isAdmin} />
        </Dialog>
      )}
      {dialog?.name === 'users' && (
        <Dialog title="Quản lý người dùng" onClose={() => setDialog(null)}>
          <UserList />
        </Dialog>
      )}
      {dialog?.name === 'feedback' && (
        <Dialog title="Gửi góp ý" onClose={() => form.leave(() => setDialog(null))}>
          <FeedbackForm
            workflows={workflows?.filter(({ enabled }) => enabled) ?? []}
            initialId={selected?.id}
            onDirtyChange={form.setDirty}
            onSent={(feedbackId, workflowId) => {
              setNotice(`Cảm ơn bạn. Mã góp ý: ${feedbackId}`);
              finish(workflowId);
            }}
          />
        </Dialog>
      )}
      {dialog?.name === 'create' && (
        <Dialog title="Tạo workflow" onClose={() => form.leave(() => setDialog(null))}>
          <WorkflowForm workflow={null} onDirtyChange={form.setDirty} onSaved={finish} />
        </Dialog>
      )}
      {dialog?.name === 'manage' && (
        <Dialog title="Quản lý workflow" onClose={() => setDialog(null)}>
          <WorkflowList
            workflows={workflows ?? []}
            onOpen={(id) => {
              setDialog(null);
              show(id);
            }}
            onEdit={(id) => open({ name: 'settings', id, fromList: true })}
            onCreate={() => open({ name: 'create' })}
            onChanged={refresh}
          />
        </Dialog>
      )}
      {edited && (
        <Dialog title={`Cài đặt: ${edited.name}`} onClose={() => form.leave(leaveSettings)}>
          <WorkflowForm workflow={edited} onDirtyChange={form.setDirty} onSaved={saved} />
          {!edited.isDefault && (
            <div className="danger">
              <ToggleWorkflowButton workflow={edited} onChanged={refresh} />
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}

interface ViewProps {
  version: number;
  phase: PhaseKey | null;
  workflow: Parameters<typeof PhaseDetails>[0]['workflow'];
  isAdmin: boolean;
  onSelect(phase: PhaseKey | null): void;
  onDirtyChange(dirty: boolean): void;
  onSaved(): void;
}

function WorkflowView({ version, phase, workflow, isAdmin, onSelect, onDirtyChange, onSaved }: ViewProps) {
  const load = useCallback(() => getRoadmap(workflow.id), [workflow.id]);
  const { data: roadmap, error } = usePolling(load, messageOf, version);
  const [run, setRun] = useState<{ id: string; replay: number } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const item = roadmap?.feedback.find(({ id }) => id === run?.id) ?? null;
  const runId = run?.id;

  useEffect(() => {
    if (runId) top.current?.scrollIntoView?.({ block: 'nearest', behavior: isMotionOff() ? 'auto' : 'smooth' });
  }, [runId]);

  const choose = (id: string) => setRun({ id, replay: (run?.replay ?? 0) + 1 });

  return (
    <div className="view">
      <div className="view-main">
        <div ref={top} className="run-slot">
          {item && <FeedbackRun key={item.id} item={item} isAdmin={isAdmin} onReplay={() => choose(item.id)} onClose={() => setRun(null)} />}
        </div>
        <WorkflowCanvas workflowId={workflow.id} roadmap={roadmap} selected={phase} run={item} replay={run?.replay ?? 0} onSelect={onSelect} />
        <FeedbackList roadmap={roadmap} error={error} isAdmin={isAdmin} selectedId={item?.id ?? null} onSelect={choose} />
      </div>
      {phase && (
        <motion.div className="details-slot" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
          <PhaseDetails
            key={phase}
            workflow={workflow}
            phase={phase}
            isAdmin={isAdmin}
            onClose={() => onSelect(null)}
            onDirtyChange={onDirtyChange}
            onSaved={onSaved}
          />
        </motion.div>
      )}
    </div>
  );
}
