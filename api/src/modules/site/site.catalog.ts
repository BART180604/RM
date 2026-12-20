export interface SiteTemplateDefinition {
  id: string
  label: string
  themes: readonly string[]
  typographies: readonly string[]
}

/**
 * Catalogue serveur des directions proposables. Le client web garde ses
 * implémentations ; ce catalogue est la liste autorisée par l'API.
 * Ajouter un template = une entrée ici + son rendu web.
 */
export const siteTemplates: readonly SiteTemplateDefinition[] = [
  {
    id: 'luxury-dining',
    label: 'Table d’hôte éditoriale',
    themes: ['pure-white-gold', 'obsidian-champagne'],
    typographies: ['instrument-dm', 'georgia-dm', 'palatino-dm']
  }
]

export function findSiteTemplate(templateId: string): SiteTemplateDefinition | null {
  return siteTemplates.find((template) => template.id === templateId) ?? null
}
