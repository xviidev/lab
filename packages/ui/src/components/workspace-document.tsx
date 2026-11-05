import { ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import { EvetryLogo } from "./EvetryLogo";

export function WorkspaceDocument({ app, name, onClick }: {
  app: string;
  name: string;
  onClick: () => void;
}) {
  return <Button variant="ghost" className="editor-document" onClick={onClick} aria-label={`Dokumen ${app}`}>
    <span className="editor-identity"><EvetryLogo className="size-auto h-4 w-16 shrink-0 fill-current" /><span>{app}</span></span>
    <span className="editor-document-name"><span className="truncate">{name}</span><ChevronDown data-icon="inline-end" /></span>
  </Button>;
}
