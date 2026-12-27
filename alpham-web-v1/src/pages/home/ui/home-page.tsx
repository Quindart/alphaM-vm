import { useState } from 'react';
import type { User } from '@/entities/session';
import { listWorkflows, type PhaseKey } from '@/entities/workflow';
import { WorkflowForm } from '@/features/edit-workflow';
import { FeedbackForm } from '@/features/send-feedback';
import { SignOutButtons } from '@/features/sign-out';
import { messageOf } from '@/shared/api';
import { usePolling } from '@/shared/lib';
import { PageFooter } from '@/widgets/page-footer';
import { PageHeader } from '@/widgets/page-header';
import { PhaseSettingsPanel } from '@/widgets/phase-settings';
import { WorkflowRoadmap } from '@/widgets/workflow-roadmap';
import { WorkflowSwitcher } from '@/widgets/workflow-switcher';

interface Props {
  user: User;
  onSignedOut(): void;
}

export function HomePage({ user, onSignedOut }: Props) {
  const [version, setVersion] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [phase, setPhase] = useState<PhaseKey | null>(null);
  const [form, setForm] = useState<'create' | 'edit' | null>(null);
  const { data: workflows, error } = usePolling(listWorkflows, messageOf, version);
  const selected = workflows?.find(({ id }) => id === selectedId) ?? workflows?.[0];
  const refresh = () => setVersion((count) => count + 1);

  function select(id: number) {
    setSelectedId(id);
    setPhase(null);
    setForm(null);
  }

  return (
    <>
      <PageHeader>
        <div className="account">
          <span>{user.email}</span>
          <SignOutButtons onSignedOut={onSignedOut} />
        </div>
      </PageHeader>
      <main>
        {!selected && (
          <section className="card" aria-label="Workflow">
            {error ? <p className="error" role="alert">{error}</p> : <p role="status">Đang tải…</p>}
          </section>
        )}
        {workflows && selected && (
          <>
            <WorkflowSwitcher
              workflows={workflows}
              selected={selected}
              isAdmin={user.isAdmin}
              onSelect={select}
              onCreate={() => setForm('create')}
              onEdit={() => setForm('edit')}
              onChanged={refresh}
            />
            {form && (
              <WorkflowForm
                key={form}
                workflow={form === 'edit' ? selected : null}
                onClose={() => setForm(null)}
                onSaved={(id) => {
                  select(id);
                  refresh();
                }}
              />
            )}
            <WorkflowRoadmap
              key={selected.id}
              workflowId={selected.id}
              refreshKey={version}
              selected={phase}
              onSelect={user.isAdmin ? setPhase : undefined}
            >
              {phase && <PhaseSettingsPanel key={phase} workflowId={selected.id} phase={phase} onClose={() => setPhase(null)} />}
            </WorkflowRoadmap>
          </>
        )}
        <FeedbackForm workflows={workflows?.filter(({ enabled }) => enabled) ?? []} onSent={refresh} />
      </main>
      <PageFooter>
        <a href="#feedback">Góp ý cho chúng tôi</a>
      </PageFooter>
    </>
  );
}
