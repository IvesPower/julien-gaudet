Feature: Projects page
  Every project from the content files is shown in full on one page, with an
  anchor to share a direct link.

  Scenario Outline: Read the projects
    When I open "<path>"
    Then the main heading is "<heading>"
    And the project "podcleaner-clips" shows "<usable>"
    And the project "podcleaner-editor" shows "<dev>"
    And the project "podcleaner-clips" links "<github>" to "https://github.com/IvesPower/podcleaner-clips"
    And the project "podcleaner-editor" links "<github>" to "https://github.com/IvesPower/podcleaner-editor"
    And the page does not contain "order:"
    And the page does not contain "status:"
    And the page has a link to "<podcast>"
    And the page has a link "IvesPower" to "https://github.com/IvesPower"
    And the project "podcleaner-clips" shows "uv tool install git+https://github.com/IvesPower/podcleaner-clips"
    And the page has no accessibility violations

    Examples:
      | path         | heading  | usable     | dev              | github          | podcast     |
      | /fr/projets  | Projets  | Utilisable | En développement | Voir sur GitHub | /fr/podcast |
      | /en/projects | Projects | Usable     | In development   | View on GitHub  | /en/podcast |

  Scenario: Share a direct link to a project
    When I open "/fr/projets#podcleaner-editor"
    Then the project "podcleaner-editor" shows "Raccourcit les blancs de plus d’une seconde."

  Scenario Outline: The projects page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/projets"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario: Both projects are the same block
    When I open "/fr/projets"
    Then the project "podcleaner-clips" has a rust band with "podcleaner-clips"
    And the project "podcleaner-editor" has a rust band with "podcleaner-editor"

  Scenario: Copy the install command
    When I open "/fr/projets"
    Then the install command of "podcleaner-clips" is "uv tool install git+https://github.com/IvesPower/podcleaner-clips"

  Scenario Outline: The focus ring shows on a project card
    When I open "/fr/projets"
    Then the focus ring of the <target> of "<slug>" is rust

    Examples:
      | target         | slug              |
      | GitHub link    | podcleaner-editor |
      | GitHub link    | podcleaner-clips  |
      | install command | podcleaner-clips |
