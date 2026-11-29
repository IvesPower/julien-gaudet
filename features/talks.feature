Feature: Talks page
  Every talk is one block listing each time it was given, with an anchor
  per talk and per session.

  Scenario Outline: Browse the talks
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page has a link "<sessionize>" to "https://sessionize.com/julien-gaudet/"
    And the page has no accessibility violations

    Examples:
      | path            | heading     | sessionize         |
      | /fr/conferences | Conférences | Profil Sessionize  |
      | /en/talks       | Talks       | Sessionize profile |

  Scenario: A talk given several times is a single block
    When I open "/fr/conferences"
    Then the talk "concevons-nous-toujours-des-applications-pour-les-humains" lists 5 sessions
    And the page has exactly one block for that talk

  Scenario: Share a direct link to a session
    When I open "/fr/conferences#devlille-2026"
    Then the session "devlille-2026" is in view
    And the session "devlille-2026" has a link "Voir le replay" to "https://www.youtube.com/watch?v=eiWp1WDnSto&t=11s"

  Scenario: Talk photos stay out of the gallery
    When I open "/fr/photo"
    Then no image comes from "/conferences/"

  Scenario: The language of a session is shown only when it differs from the page
    When I open "/en/talks"
    Then the page does not contain "In English"
    When I open "/fr/conferences"
    Then the session "axa-summit-barcelona-2024" shows "En anglais"
