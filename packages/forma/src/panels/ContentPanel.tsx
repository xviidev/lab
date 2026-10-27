import { BannerSettingsPanel as TemplateInputsForm } from "./TemplateInputsForm";
import {
  BANNER_TEMPLATES,
  getBannerTemplate,
} from "../templates/banner-templates";
import { useStudio } from "../studio-context";

export function ContentPanel() {
  const { activePage, setPageDraft, setSidebarMode, formatTitle, titleRef } =
    useStudio();

  const template =
    getBannerTemplate(activePage.templateId) ?? BANNER_TEMPLATES[0];

  return (
    <TemplateInputsForm
      page={activePage}
      template={template}
      onPageUpdate={setPageDraft}
      onOpenAssets={() => setSidebarMode("assets")}
      onHighlight={formatTitle}
      titleRef={titleRef}
    />
  );
}
