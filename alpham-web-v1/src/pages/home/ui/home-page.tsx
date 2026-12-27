import { useState } from 'react';
import type { User } from '@/entities/session';
import type { PhaseKey } from '@/entities/workflow';
import { FeedbackForm } from '@/features/send-feedback';
import { SignOutButtons } from '@/features/sign-out';
import { PageFooter } from '@/widgets/page-footer';
import { PageHeader } from '@/widgets/page-header';
import { PhaseSettingsPanel } from '@/widgets/phase-settings';
import { WorkflowRoadmap } from '@/widgets/workflow-roadmap';

interface Props {
  user: User;
  onSignedOut(): void;
}

export function HomePage({ user, onSignedOut }: Props) {
  const [phase, setPhase] = useState<PhaseKey | null>(null);
  const [sent, setSent] = useState(0);

  return (
    <>
      <PageHeader>
        <div className="account">
          <span>{user.email}</span>
          <SignOutButtons onSignedOut={onSignedOut} />
        </div>
      </PageHeader>
      <main>
        <WorkflowRoadmap refreshKey={sent} selected={phase} onSelect={user.isAdmin ? setPhase : undefined}>
          {phase && <PhaseSettingsPanel key={phase} phase={phase} onClose={() => setPhase(null)} />}
        </WorkflowRoadmap>
        <FeedbackForm onSent={() => setSent((count) => count + 1)} />
      </main>
      <PageFooter>
        <a href="#feedback">Góp ý cho chúng tôi</a>
      </PageFooter>
    </>
  );
}
