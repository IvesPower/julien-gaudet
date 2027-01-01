Feature: Contact form
  The contact block of the home page holds a form: a topic, a name, an email
  and a message, sent to Julien by email. It works without JavaScript.

  @mail-dry-run
  Scenario Outline: Send a message (<path>)
    Given the clock is under test control
    When I open "<path>"
    And I fill in "<name>" with "Ada Lovelace"
    And I fill in "<email>" with "ada@example.com"
    And I fill in "Message" with "Hello Julien, shall we talk?"
    And I take my time
    And I click the button "<send>"
    Then I see "<sent>"
    And the confirmation is focused
    And the contact block has no accessibility violations

    Examples:
      | path | name | email  | send    | sent                    |
      | /fr  | Nom  | E-mail | Envoyer | Merci, message envoyé ! |
      | /en  | Name | Email  | Send    | Thanks, message sent!   |

  Scenario: The chosen topic changes color as one
    When I open "/fr"
    Then the text and the background of the topic "Un projet" change together

  Scenario: A missing name is pointed out
    When I open "/fr"
    And I fill in "E-mail" with "ada@example.com"
    And I fill in "Message" with "Bonjour Julien, on en parle ?"
    And I click the button "Envoyer"
    Then the field "Nom" shows the error "Indique ton nom."
    And the field "Nom" is focused
    And the contact block has no accessibility violations

  Scenario: Leaving a field checks it
    When I open "/fr"
    And I fill in "E-mail" with "ada"
    Then the field "E-mail" shows no error
    When I leave the field "E-mail"
    Then the field "E-mail" shows the error "Cet e-mail n’a pas l’air valide."
    And the field "Nom" shows no error
    When I fill in "E-mail" with "ada@example.com"
    And I leave the field "E-mail"
    Then the field "E-mail" shows no error

  Scenario Outline: The checks are downloaded only for a visitor who writes (<path>)
    When I open "<path>"
    Then no script of the page holds the form checks

    Examples:
      | path        |
      | /fr         |
      | /fr/projets |

  Scenario: Entering the form downloads the checks
    When I open "/fr"
    And I focus the field "Nom"
    Then a script of the page holds the form checks

  Scenario: A field in error has a single ring
    When I open "/fr"
    And I click the button "Envoyer"
    Then the field "Nom" is focused
    And the field "Nom" has a single ring

  @mail-dry-run
  Scenario: Sending from a wrong field needs one click
    Given the clock is under test control
    When I open "/fr"
    And I fill in "Nom" with "Ada Lovelace"
    And I fill in "E-mail" with "ada@example.com"
    And I fill in "Message" with "Court"
    And I click the button "Envoyer"
    Then the field "Message" is focused

  @mail-dry-run
  Scenario: A message sent too fast comes back
    Given the clock is under test control
    When I open "/fr"
    And I fill in "Nom" with "Ada Lovelace"
    And I fill in "E-mail" with "ada@example.com"
    And I fill in "Message" with "Bonjour Julien, on en parle ?"
    And I click the button "Envoyer"
    Then I see "Ton message est parti un peu vite. Vérifie-le, puis renvoie-le."
    And the button "Envoyer" is focused
    And the field "Message" contains "Bonjour Julien, on en parle ?"

  @mail-dry-run
  Scenario: The visitor keeps the message when sending fails
    Given the clock is under test control
    When I open "/fr"
    And I choose the topic "Un projet"
    And I fill in "Nom" with "Ada Lovelace"
    And I fill in "E-mail" with "ada@example.com"
    And I fill in "Message" with "Bonjour Julien [dry-run-fail]"
    And I take my time
    And I click the button "Envoyer"
    Then I see "Le message n’est pas parti. Réessaie dans quelques minutes, ou écris-moi sur LinkedIn."
    And the button "Envoyer" is focused
    And the topic "Un projet" is selected
    And the field "Nom" contains "Ada Lovelace"
    And the field "E-mail" contains "ada@example.com"
    And the field "Message" contains "Bonjour Julien [dry-run-fail]"

  @mail-dry-run
  Scenario: The button waits while the message is sent
    Given the clock is under test control
    When I open "/fr"
    And I fill in "Nom" with "Ada Lovelace"
    And I fill in "E-mail" with "ada@example.com"
    And I fill in "Message" with "Bonjour Julien [dry-run-slow]"
    And I take my time
    And I click the button "Envoyer"
    Then the button "Envoi…" is disabled
    And I see "Merci, message envoyé !"

  @mail-dry-run
  Scenario: Send a message without JavaScript
    Then without JavaScript, sending from "/fr" shows "Merci, message envoyé !"

  Scenario: A missing name is pointed out without JavaScript
    Then without JavaScript, sending from "/fr" with no name shows the error "Indique ton nom." and keeps the email and message

  @mail-dry-run
  Scenario: Write another message without JavaScript
    Then without JavaScript, "Écrire un autre message" after sending from "/fr" empties the field "Nom"

  Scenario Outline: A link can preselect the topic (<path>)
    When I open "<path>"
    Then the topic "<topic>" is selected

    Examples:
      | path                            | topic          |
      | /fr?sujet=conference#contact    | Une conférence |
      | /en?topic=project#contact       | A project      |
      | /fr                             | Une question   |

  Scenario: The arrow keys move between topics
    When I open "/fr"
    And I focus the topic "Une question"
    And I press "ArrowLeft"
    Then the topic "Un projet" is selected

  @mail-dry-run
  Scenario: Write another message
    Given the clock is under test control
    When I open "/fr"
    And I fill in "Nom" with "Ada Lovelace"
    And I fill in "E-mail" with "ada@example.com"
    And I fill in "Message" with "Bonjour Julien, on en parle ?"
    And I take my time
    And I click the button "Envoyer"
    And I click the link "Écrire un autre message" in the contact block
    Then the field "Nom" is empty

  Scenario: The empty form on a phone
    Given the viewport is 390 pixels wide
    When I open "/fr"
    Then the page has no accessibility violations

  # Axe looks at the contact block only: once scrolled to the form, the JG
  # monogram of the translucent header fails contrast over the rust panel, a
  # known issue outside this feature.
  @mail-dry-run
  Scenario Outline: The <state> form at <width> pixels
    Given the clock is under test control
    And the viewport is <width> pixels wide
    When I open "/fr"
    And I bring the contact form to the <state> state
    Then the contact block has no accessibility violations

    Examples:
      | width | state |
      | 390   | error |
      | 390   | sent  |
      | 1440  | error |
      | 1440  | sent  |
