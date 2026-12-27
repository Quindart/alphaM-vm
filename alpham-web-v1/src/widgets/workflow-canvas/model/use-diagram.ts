import { useState } from 'react';
import { DEFAULT_DIAGRAM, parseDiagram, type Diagram } from './diagram.ts';

const storageKey = (workflowId: number): string => `workflow-diagram:${workflowId}`;

function load(workflowId: number): Diagram {
  try {
    return parseDiagram(localStorage.getItem(storageKey(workflowId)));
  } catch {
    return DEFAULT_DIAGRAM;
  }
}

function save(workflowId: number, diagram: Diagram): void {
  try {
    localStorage.setItem(storageKey(workflowId), JSON.stringify(diagram));
  } catch {
    return;
  }
}

export function useDiagram(workflowId: number) {
  const [diagram, setDiagram] = useState(() => load(workflowId));
  const [past, setPast] = useState<Diagram[]>([]);

  return {
    diagram,
    canUndo: past.length > 0,
    preview: setDiagram,
    commit(next: Diagram, previous = diagram) {
      setPast((items) => [...items, previous]);
      setDiagram(next);
      save(workflowId, next);
    },
    undo() {
      const previous = past.at(-1);
      if (!previous) return undefined;
      setPast(past.slice(0, -1));
      setDiagram(previous);
      save(workflowId, previous);
      return previous;
    },
  };
}
