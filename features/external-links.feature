Feature: Links to other sites
  A link to another site opens in a new tab, so the visitor never leaves
  this site, and says so to screen readers.

  Scenario Outline: Every link to another site on <path> opens in a new tab
    When I open "<path>"
    Then every link to another site opens in a new tab

    Examples:
      | path                    |
      | /fr                     |
      | /en/experience          |
      | /fr/conferences         |
      | /en/projects            |
      | /fr/podcast             |
      | /fr/mentions-legales    |
