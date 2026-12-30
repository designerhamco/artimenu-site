import { getDiningTemplateFeatures, getDiningTemplateTier } from '@/lib/dining-product-tiers';
import { templateSubscriptionPricing } from '@/lib/template-subscription-pricing';
import { getTemplatePreviewRouteKey, resolveTemplatePreviewRouteKey, templateCatalog, type TemplateCatalogItem } from '@/lib/templates';
import { getCatalogDesign, getCatalogPricing, getSelectableCatalogDesign } from './catalog-designs';
import { getServiceCategoryLabel } from './service-categories';
export type PublicTemplateDetail = Omit<TemplateCatalogItem, "key" | "categoryLabel" | "name" | "description"> & {key:string;categoryLabel:string;name:string;description:string};
export function getPublicTemplateDetail(routeKey:string) {
  const design=getCatalogDesign(routeKey);
  if(design?.kind==='standard') {
    const base=templateCatalog.find(t=>t.key===design.templateKey&&t.status==='available');
    return base?{...base,key:design.id,name:design.name,description:design.description,categoryLabel:'기본 디자인'}:null;
  }
  const key=resolveTemplatePreviewRouteKey(routeKey);
  const template=templateCatalog.find(t=>t.key===key&&(t.status==='available'||(t.status==='retired'&&design?.templateKey===t.key)));
  return template?{...template,name:design?.name??template.name}:null;
}
export function getTemplateDetailHref(templateKey:string) {
  return getCatalogDesign(templateKey)?.detailHref??`/templates/${getTemplatePreviewRouteKey(templateKey)}`;
}
export function getTemplateDetailInfo(template:PublicTemplateDetail) {
  const design=getCatalogDesign(template.key);
  const display=template.service==='display';
  const multiPage=design?design.service==='dining':!display&&getDiningTemplateTier(template.key)==='multi';
  const features=getDiningTemplateFeatures(design?.templateKey??template.key);
  const pricing=display?templateSubscriptionPricing.display:getCatalogPricing(multiPage?'dining':'basic',design?.kind??'designer');
  const productKey=display?'business_display_monthly':multiPage?'business_basic_multi_monthly':'business_basic_single_monthly';
  const serviceLabel=getServiceCategoryLabel(display?'display':multiPage?'dining':'basic');
  return {display,multiPage,features,pricing,serviceLabel,selectable: Boolean(getSelectableCatalogDesign(template.key)),
    formatLabel:`${serviceLabel} ${design?.kind==='standard'?'기본 디자인':'디자인 템플릿'}`,
    previewHref:design?.previewHref??`${getTemplateDetailHref(template.key)}/preview`,
    startHref:design?.startHref??(display?`/apply/display?template=${template.key}`:`/apply/basic?product=${productKey}&template=${template.key}`),
    listHref:`/templates?plan=${display?'display':multiPage?'dining':'basic'}&category=${design?.kind??'designer'}`,
    images:design?.images??[{src:`/template-previews/${getTemplatePreviewRouteKey(template.key)}.jpg`,label:"메뉴판 디자인"}],
    image:design?.image??`/template-previews/${getTemplatePreviewRouteKey(template.key)}.jpg`};
}
