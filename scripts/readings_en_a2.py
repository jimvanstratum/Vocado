#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""readings_en_a2.py — Engelse leesteksten A2 (toetslessen 70–120)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from en_common import R, check_readings

PART = [
R(70, 'A2', 'A journey to remember', """
Last summer we travelled by train for the first time. Two years ago we went to Wales, but this journey was different: we took the train to Scotland.
I packed my rucksack the night before. Unfortunately, there was a delay of two hours. While we were waiting, a friendly tourist told us a strange but true story about a ghost in a castle. My brother didn't believe it. "In my opinion, ghosts are not real," he said. I disagreed!
Although the journey was long, I enjoyed it. The mountains were amazing, and the people were kind and polite. Dad was busy with his diary, so he didn't see much. Next year we will probably go again. I think it was the best holiday ever!
""",
  ('Waarom duurde de reis langer dan gepland?', ['De trein was vol', 'Er was twee uur vertraging', 'Ze waren hun rugzak vergeten', 'Ze moesten bij de grens wachten'], 1),
  ('Wie vertelde het verhaal over een spook?', ['De broer', 'Papa', 'De conducteur', 'Een vriendelijke toerist'], 3),
  ('Wat vond de verteller van de bergen?', ['Geweldig', 'Saai', 'Te koud', 'Gevaarlijk'], 0)),
R(80, 'A2', 'The school concert', """
Our school has a band. I play the drums, my friend Aisha plays the violin and our neighbour Sam sings. He has a wonderful voice.
Last Friday we played on a real stage for the first time. Before the concert I felt strange and had no energy. "You should relax," said our music teacher. "Breathe slowly. Nature can wait, the grass will still grow tomorrow!" Everyone laughed, and the stress was gone.
The music was loud and the fans started to clap. After the last song, the head teacher gave us a prize: a painting by a local artist. Then there was a picnic with sweet cakes and a cup of tea for everyone. It was a lovely evening, wasn't it? I love playing in a band. Friendship and music: that is life!
""",
  ('Welk instrument bespeelt de verteller?', ['Viool', 'Gitaar', 'Drums', 'Piano'], 2),
  ('Welk advies gaf de muziekleraar voor het concert?', ['Ontspannen en langzaam ademen', 'Harder spelen', 'Meer water drinken', 'Naar huis gaan'], 0),
  ('Wat kreeg de band als prijs?', ['Een nieuwe viool', 'Een picknickmand', 'Zakgeld', 'Een schilderij van een kunstenaar uit de buurt'], 3)),
R(90, 'A2', 'The robot club', """
Maya is a student at a school in Bristol. Her favourite subject is science. She used to watch television every evening, but now she spends her time at the robot club. Every member of the club has to follow one rule: you mustn't throw away old machines. "If we protect the earth, the world will be a better place," says Maya.
Last month the club built a robot from plastic bottles and an old radio. It can count to a hundred and it keeps the classroom clean! Maya couldn't believe it when the local newspaper wrote about them. Everyone in her community was proud.
Maya's dream is to study at university and invent a rocket that flies to the moon. "I hope to become a scientist when I grow up," she says. Well done, Maya!
""",
  ('Wat deed Maya vroeger elke avond?', ['Naar de radio luisteren', 'Televisie kijken', 'Huiswerk maken', 'Naar de robotclub gaan'], 1),
  ('Wat is de regel van de club?', ['Je moet elke week komen', 'Je mag niet te laat zijn', 'Je mag oude apparaten niet weggooien', 'Je moet zelf plastic meenemen'], 2),
  ('Waar droomt Maya van?', ['Een raket uitvinden die naar de maan vliegt', 'Bij de krant werken', 'Een eigen school beginnen', 'Lerares worden'], 0)),
R(100, 'A2', "A surprise for Grandma", """
"Have you ever organised a party?" my sister asked. "No, never," I said. "But let's try!" Grandma has lived in her flat on the second floor for thirty years, and tomorrow she is moving to a small house with a garden.
We have already written a shopping list and we have just bought fresh strawberries at the market. I haven't found the recipe for her favourite cake yet, but Mum has promised to help. First, we cut the fruit. Then we mix the ingredients and put the cake in the oven.
We are inviting every guest for four o'clock, and Dad is taking Grandma to the cinema first, so she won't see anything. I am looking forward to seeing her face when she opens the door. "Sounds good!" says my sister. "You are making great progress as a cook!"
""",
  ('Waarom organiseren de kinderen een feest?', ['Oma is jarig', 'Oma komt terug van vakantie', 'Het is kerst', 'Oma gaat verhuizen'], 3),
  ('Wat hebben ze net op de markt gekocht?', ['Een taart', 'Verse aardbeien', 'Bloemen', 'Eieren en melk'], 1),
  ('Waar is oma terwijl de kinderen alles klaarmaken?', ['In de bioscoop met papa', 'In haar nieuwe tuin', 'Op de markt', 'Bij de buren'], 0)),
R(110, 'A2', 'A weekend in the Lake District', """
Dear Tom,
We are at a campsite in the Lake District. The journey was terrible: there was an accident on the motorway and we were in a traffic jam for two hours. Dad was upset, but it was not his fault.
On Saturday we wanted to hike and climb a hill, but I made a mistake: I forgot my boots! Our guide, a tall man with a grey beard, lent me a pair. They were too tight, but I didn't complain. We usually have a snack at eleven, so we stopped for a sausage and a piece of pie. Delicious!
Tomorrow we are planning to hire bikes and cycle along the lake. Don't worry, I will wear a helmet. I wish you could be here. What a pity you had to stay at home!
See you soon,
Emma
""",
  ('Waarom stond de familie in de file?', ['Er werd aan de weg gewerkt', 'Het sneeuwde', 'Er was een ongeluk op de snelweg', 'De auto was kapot'], 2),
  ('Wat was Emma vergeten?', ['Haar wandelschoenen', 'Haar helm', 'Haar tussendoortje', 'Haar fiets'], 0),
  ('Wat gaan ze morgen doen?', ['Een berg beklimmen', 'Naar huis rijden', 'Zwemmen in het meer', 'Fietsen huren en langs het meer fietsen'], 3)),
R(120, 'A2', 'Bonfire Night', """
It is the fifth of November: Bonfire Night! According to the forecast, it might rain tonight, but nobody in our street wants to stay at home. Watching the fireworks together is a very old British tradition.
My uncle Ben, who has worked as an engineer for twenty years, has built a big fire in the valley behind the primary school. Mum has made pancakes and hot chocolate. It is freezing, so I am wearing my new trainers and two jumpers.
A journalist from the local magazine is here too. She wants to write an article about our village. "Can you spell your name for me?" she asks. I answer in my best English, and she says my pronunciation is brilliant!
Then the sky is full of colour. No thunder, no lightning: only fireworks. I will never forget this night.
""",
  ('Wat zegt de weersverwachting?', ['Het wordt een warme avond', 'Het gaat misschien regenen', 'Er komt onweer', 'Het gaat sneeuwen'], 1),
  ('Wat doet oom Ben voor werk?', ['Hij is journalist', 'Hij is leraar', 'Hij is ingenieur', 'Hij is dierenarts'], 2),
  ('Waarom is de journalist in het dorp?', ['Ze wil een artikel over het dorp schrijven', 'Ze woont er', 'Ze komt het vuurwerk aansteken', 'Ze geeft Engelse les'], 0)),
]

if __name__ == '__main__':
    check_readings(PART, 'A2', range(70, 121, 10)); print('ok')
