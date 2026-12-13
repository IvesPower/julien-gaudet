Feature: Legal notice
  The legal notice names the publisher, how to reach him and the host.

  Scenario Outline: Read the legal notice
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page contains "Vercel Inc."
    And the page contains "<data>"
    And the page contains "Resend"
    And the page has a link to "mailto:julien.gaudet.iv@gmail.com"
    And the page has no accessibility violations

    Examples:
      | path                 | heading          | data                 |
      | /fr/mentions-legales | Mentions légales | Données personnelles |
      | /en/legal-notice     | Legal notice     | Personal data        |
