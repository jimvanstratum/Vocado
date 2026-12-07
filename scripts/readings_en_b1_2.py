#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""readings_en_b1_2.py — Engelse leesteksten B1 (toetslessen 190–240)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from en_common import R, check_readings
PART = [
R(190, 'B1', 'A school trip to York', """
Last month our class went on a trip to York. Earlier that day it had started to rain, but nobody minded. Our guide, a young archaeologist, told us that the Romans had founded the city almost two thousand years ago. Later the Vikings invaded the north of England and York became the capital of their lands.
First we visited the cathedral, which people in York call the Minster. It was built in the Middle Ages and took more than two centuries to finish. The stained glass is being restored at the moment, so one tower was hidden behind plastic. Never before had I seen such a huge building.
In the afternoon a choir was singing a carol, although it was only November! According to legend, a ghost walks through the oldest street at night. We did not see it. On the bus home I noticed that I had left my umbrella in the cathedral. At the end of the day, it was a small price for a remarkable trip.
""",
  ('Wie hadden de stad volgens de gids gesticht?', ['De Vikingen', 'De Romeinen', 'De Normandiërs', 'De Victorianen'], 1),
  ('Waarom was één toren niet goed te zien?', ['Het was te mistig', 'De kathedraal was gesloten', 'Het glas-in-lood wordt gerestaureerd', 'De toren was ingestort'], 2),
  ('Wat had de verteller in de kathedraal laten liggen?', ['Een paraplu', 'Een fototoestel', 'Een rugzak', 'Een jas'], 0)),
R(200, 'B1', 'Moving to Bristol', """
When Hannah got a job in Bristol, she needed a flat quickly. An estate agent showed her a furnished flat in a lively residential area, a stone's throw from the high street. The landlord wanted a deposit of £900 and the rent was £750 a month, bills included. Hannah checked her balance and sighed: her savings were almost gone. Still, she signed the tenancy agreement the same day.
Her brother came with a van to help her move in. One cardboard box was marked "glass", but he dropped it on the stairs. "I should have carried that one myself," Hannah said. "If I had used more bubble wrap, Grandma's teapot would not have broken."
It took her two weeks to unpack and a little longer to settle in. Now she loves the area: it is well-connected and everything is within walking distance. "I wish I had moved here earlier!" she says. "If I had stayed in my old village, I would still be spending two hours a day on the bus."
""",
  ('Hoeveel huur betaalt Hannah per maand?', ['£900', '£600', '£750', '£1.650'], 2),
  ('Wat ging er kapot tijdens de verhuizing?', ['De theepot van oma', 'Een lamp', 'Een spiegel', 'De bank'], 0),
  ('Waarom is Hannah blij met haar nieuwe buurt?', ['De huur is er heel laag', 'Alles is goed bereikbaar en op loopafstand', 'Haar broer woont om de hoek', 'Het is er heel stil'], 1)),
R(210, 'B1', 'Exam week', """
It was the week before the mock exam, and Daniel was nervous. His head teacher had advised all the pupils to start their revision early, but Daniel had not listened. On Monday his friend Priya asked him if he had finished his history coursework. He had to confess that he had not even written a first draft.
"Apparently the examiner is very strict about spelling," Priya said. "To some extent that is fair, but it is not necessarily a problem." She encouraged him to make an outline and to summarise each paragraph of his notes in one sentence.
Daniel was doubtful. On the one hand, it sounded like a clever approach. Having said that, there were only five days left. Still, he supposed it was worth trying. That night he made a timetable and began to take notes.
The following day he felt calmer. A week later he sat the exam. His mind did not go blank, and he got a good grade. "It seems your method works," he told Priya. "Next term I will ask you sooner."
""",
  ('Wat had de directeur de leerlingen aangeraden?', ['Meer te slapen', 'Vroeg te beginnen met leren', 'Samen te werken', 'Elke dag een opstel te schrijven'], 1),
  ('Wat moedigde Priya Daniel aan te doen?', ['Alles uit het hoofd te leren', 'De examinator een brief te schrijven', 'Het examen uit te stellen', 'Een opzet te maken en elke alinea samen te vatten'], 3),
  ('Hoe liep het examen af?', ['Hij haalde een goed cijfer', 'Hij kreeg een black-out', 'Hij moest een herkansing doen', 'Hij kwam te laat'], 0)),
R(220, 'B1', 'Two friends', """
Maya and Chloe have been close friends since primary school. They get on well with each other, although they are quite different. Maya is outgoing and rather stubborn; Chloe is modest, down-to-earth and fairly quiet. "I hate getting up early," Maya often says. "So do I," answers Chloe. They have a lot in common after all.
Last spring they had their first real row. Maya was under pressure at school and forgot Chloe's birthday. Chloe felt hurt, but she did not open up about it. Instead she began to sulk. For two weeks they hardly spoke to each other. Deep down, both of them knew it was a silly misunderstanding, but neither wanted to give in.
In the end Maya rang the doorbell. "I never meant to offend you," she said. "What a bad friend I have been!" Chloe did not hold a grudge, and they made up over a cup of tea. "You can always confide in me," Chloe said. Maya smiled: "And you can rely on me, but please tell me when it is your birthday!"
""",
  ('Hoe wordt Chloe beschreven?', ['Spontaan en koppig', 'IJdel en gierig', 'Bescheiden, nuchter en vrij rustig', 'Fel en driftig'], 2),
  ('Waarom kregen ze ruzie?', ['Maya vergat de verjaardag van Chloe', 'Chloe had een geheim verteld', 'Ze wilden dezelfde jurk', 'Maya kwam te laat op school'], 0),
  ('Wie zette de eerste stap om het goed te maken?', ['Chloe schreef een brief', 'Hun ouders', 'Een lerares', 'Maya belde bij Chloe aan'], 3)),
R(230, 'B1', 'A weekend in the Lake District', """
Last weekend my family went walking in the Lake District with our puppy, Biscuit. The Lake District is a hilly region in the north of England with deep valleys, cold streams and steep slopes. "We had better take our walking boots and a compass," Dad said, "because the weather is likely to change."
We followed a footpath through quiet woodland and then up a narrow ridge. We kept Biscuit on his dog lead, because sheep were everywhere. Near the summit we met a woman who works in conservation. She told us that the area is a habitat for red squirrels, an endangered species in England. Warmer winters and floods threaten their homes, she explained. "A lot can be done by planting trees," she added.
From the top we could see a wind turbine on the horizon and, far away, the sea. On the way down Biscuit began to bark at a fox, the first one I had ever seen in the wild. That evening we were tired, wet and very happy.
""",
  ('Waarom zat Biscuit aan de riem?', ['Hij was nog te jong', 'Er liepen overal schapen', 'Het pad was te steil', 'Dat was verplicht in het bos'], 1),
  ('Wat bedreigt volgens de vrouw de rode eekhoorns?', ['Vossen en adelaars', 'Toeristen', 'Windturbines', 'Warmere winters en overstromingen'], 3),
  ('Wat zagen ze vanaf de top?', ['Een windturbine en in de verte de zee', 'Een kasteel', 'Een gletsjer', 'Een natuurreservaat met zeehonden'], 0)),
R(240, 'B1', 'A festival by the sea', """
Every August the small town of Whitby, on the coast of Yorkshire, holds an arts festival. This year the line-up is better than ever, and the organiser is expecting a huge crowd. According to a review in the local paper, the Saturday concert is already sold out.
The festival opens on Friday with the premiere of a short documentary, which was made by pupils from the secondary school. It tells the story of a fisherman who paints a watercolour of the harbour every morning. After the interval, the cast will answer questions from every curious spectator.
In a large marquee next to the venue there are photographs by local people. My favourite is a close-up of an old woman's hands: a real work of art. Visitors can also try graphic design and make their own logo.
What I like best is a good musical, so on Sunday I am going to see "The Lighthouse". The soundtrack is so catchy that I have been singing it all week. If you love creativity and a great atmosphere, don't miss out!
""",
  ('Wat is er al uitverkocht?', ['De documentaire', 'De musical', 'Het concert van zaterdag', 'De hele zondag'], 2),
  ('Wie hebben de documentaire gemaakt?', ['Leerlingen van de middelbare school', 'Een bekende regisseur', 'De organisator', 'Een visser'], 0),
  ('Wat gaat de verteller op zondag doen?', ['Een logo ontwerpen', 'Naar een musical', "Foto's maken", 'Naar het strand'], 1)),
]
if __name__ == '__main__':
    check_readings(PART, 'B1', range(190, 241, 10)); print('ok')
