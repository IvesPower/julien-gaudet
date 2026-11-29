Feature: Footer
  Every page ends with the legal notice link and the copyright.

  Scenario Outline: The footer links to the legal notice
    When I open "<path>"
    Then the footer has the link "<legal>"
    And the footer shows the copyright for the current year

    Examples:
      | path         | legal            |
      | /fr/projets  | Mentions légales |
      | /en/projects | Legal notice     |
