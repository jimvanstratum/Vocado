#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""readings_en_b1_1.py — Engelse leesteksten B1 (toetslessen 130–180)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from en_common import R, check_readings

PART = [
R(130, 'B1', 'The old sweet shop', """
When my grandfather was a boy, he used to live in a small town in Yorkshire. There was a factory at the end of his street, and the noise would wake him up every morning. Every Saturday he got his pocket money. Then he would walk to the sweet shop with a classmate and spend it all on sweets.

One afternoon, Grandad was sitting in the playground when he suddenly heard thunder. A thunderstorm had started over the hills. The lightning was so bright that he was frightened, and it was such heavy rain that the street looked like a river. He ran to the sweet shop. Luckily, the owner had not closed yet. She gave him a cup of tea, and they waited together. Eventually the storm passed, and Grandad walked home. His mother was so relieved to see him!

The sweet shop disappeared many years ago, but Grandad still has a clear memory of that day. "It was the best cup of tea of my childhood," he says.
""",
  ('Wat deed opa vroeger elke zaterdag met zijn zakgeld?', ['Hij spaarde het voor een fiets', 'Hij kocht er snoep van', 'Hij gaf het aan zijn moeder', 'Hij kocht er thee van'], 1),
  ('Waarom rende opa naar de snoepwinkel?', ['Hij was zijn zakgeld vergeten', 'Zijn klasgenoot wachtte daar op hem', 'De fabriek maakte te veel lawaai', 'Er was een onweersbui losgebarsten'], 3),
  ('Hoe voelde zijn moeder zich toen hij thuiskwam?', ['Opgelucht', 'Geïrriteerd', 'Teleurgesteld', 'In de war'], 0)),
R(140, 'B1', 'A letter to Aunt Helen', """
Dear Aunt Helen,

Thank you for your letter. Mum and Dad are planning our summer journey, but we can't agree on the destination! Dad would love to explore Cornwall. He has found two places: a guesthouse near the beach and a campsite on a farm. Both of them look cosy, but neither has a swimming pool. Mum would rather stay in a youth hostel in the Lake District, because it is cheaper and more spacious.

If I could choose, I would go to Scotland. I wish we had a car that never got stuck in a traffic jam! Dad says the motorway is always busy in August, so we would have to set off very early.

What would you do if you were me? Could you give me some advice? And would you mind sending me your map of Cornwall? If I were Dad, I would book in advance, because the best rooms will not be available for long.

Love,
Sophie
""",
  ('Wat hebben het pension en de camping met elkaar gemeen?', ['Ze liggen allebei aan het strand', 'Ze zijn allebei te duur', 'Geen van beide heeft een zwembad', 'Ze liggen allebei in Schotland'], 2),
  ('Waarom wil mama liever naar de jeugdherberg?', ['Die is goedkoper en ruimer', 'Die ligt dichter bij zee', 'Die heeft een zwembad', 'Daar is het minder druk op de weg'], 0),
  ('Wat vraagt Sophie aan haar tante?', ['Om mee te gaan op reis', 'Om een kamer voor hen te boeken', 'Om haar auto te mogen lenen', 'Om advies en om haar kaart van Cornwall'], 3)),
R(150, 'B1', 'The new job', """
Priya has just started her first job. She works in the office of a small company in Bristol that makes maps. Her department has six employees, and the staff are friendly. "You must be the new translator," said a woman on Monday morning. "I'm Karen, the accountant. Whatever you need, just ask."

Priya is good at working with languages, but she was anxious about her workload. To be honest, the first week was hard. The printer broke down, so the company had it repaired, and there was a deadline for a long report on Friday. However, Karen helped her whenever she had a question. "It's a lot of work, isn't it?" Karen said. "On the other hand, you're learning fast."

Now Priya enjoys going to work. Her employer lets her start early so that she can leave at four. She is grateful for Karen's patience, and her self-confidence is growing. "It might be the best job in Bristol," she tells her parents.
""",
  ('Wat is het beroep van Karen?', ['Vertaler', 'Boekhouder', 'Loodgieter', 'Kaartenmaker'], 1),
  ('Wat gebeurde er met de printer?', ['Priya repareerde hem zelf', 'Hij werd weggegooid', 'Het bedrijf liet hem repareren', 'Karen kocht een nieuwe'], 2),
  ('Waarom mag Priya vroeg beginnen?', ['Zodat ze om vier uur weg kan', 'Omdat het rapport af moet', 'Omdat Karen dan ook begint', 'Zodat ze kan overwerken'], 0)),
R(160, 'B1', 'Clean-up day in the park', """
Last Saturday a clean-up day was organised in Greenfield Park, which is next to our school. The idea came from Mr Evans, who teaches sport. "Too much litter is thrown away here," he explained. "It is harmful to the birds, and it must be put in the bin."

Fifty people came. Each team was given gloves and bags, and the rubbish that we picked up was taken away by a lorry. Plastic bottles, which can be recycled, were put in separate bags. My friend Ben, whose dad is our GP, hurt himself: he twisted his ankle on a wet path. He was examined immediately and was told to rest. Luckily, his ankle was not swollen the next day.

Afterwards there was a football tournament. Our team managed to score twice, but we couldn't beat the teachers! Everyone was given a slice of pizza and some fruit. The more people help, the cleaner our park will be. Next year we hope to compete again, and to win.
""",
  ('Wie kwam op het idee voor de opruimdag?', ['Meneer Evans, de sportleraar', 'De vader van Ben', 'De leerlingen zelf', 'De chauffeur van de vrachtwagen'], 0),
  ('Wat overkwam Ben?', ['Hij sneed in zijn duim', 'Hij werd duizelig', 'Hij raakte zijn handschoenen kwijt', 'Hij verzwikte zijn enkel'], 3),
  ('Hoe liep het voetbaltoernooi af voor het team van de verteller?', ['Ze wonnen het toernooi', 'Ze scoorden twee keer, maar verloren van de leraren', 'Ze scoorden niet', 'Het toernooi werd afgelast'], 1)),
R(170, 'B1', 'The wrong password', """
Jack has been reading the same series of novels for ages. Although he has a lot of homework, he reads a chapter every night. Lately he has also been writing a blog about books, and so far he has forty followers.

Yesterday something strange happened. As soon as Jack got home, he tried to log in, but his password did not work. He asked his sister Ella whether she had used his laptop. She replied that she had not touched it. Then she asked him if he had changed his password. Jack had no idea. Due to a problem with the battery, the laptop had crashed twice that week.

In the end Mum found out the reason: Jack had typed his password with the wrong keyboard language! She told him to write it down and not to share it with anyone. Despite the trouble, Jack finished his blog that evening. According to the first comment, the author of the series had read it herself!
""",
  ('Waarover schrijft Jack zijn blog?', ['Over computers', 'Over zijn huiswerk', 'Over boeken', 'Over zijn zus'], 2),
  ('Wat antwoordde Ella op de vraag van Jack?', ['Dat ze zijn laptop niet had aangeraakt', 'Dat ze zijn wachtwoord had veranderd', 'Dat de batterij leeg was', 'Dat mama de laptop had gebruikt'], 0),
  ('Waardoor kon Jack niet inloggen?', ['De laptop was kapot', 'Hij typte met de verkeerde toetsenbordtaal', 'Hij was zijn wachtwoord vergeten', 'Iemand had zijn blog verwijderd'], 1)),
R(180, 'B1', 'A year in Edinburgh', """
Lotte is a Dutch student who has been living in Edinburgh, the capital of Scotland, for nearly a year. At first, many things seemed strange. The city is not as flat as her home town, and the weather is by far the wettest she has ever known. In January it was absolutely freezing!

Now she is used to British etiquette. She waits in the queue at the bus stop, she makes small talk about the weather, and she says "cheers" to the bus driver. She has also got used to the food. Her favourite meal is a Sunday roast with gravy, and she thinks scones are even tastier than Dutch biscuits.

Lotte's target is to improve her English step by step. "Unless I practise every day, I won't make progress," she says. If she had more time, she would explore the islands in the far north. Next month she intends to visit a rural region near the English border. She is really looking forward to going.
""",
  ('Hoe lang woont Lotte al in Edinburgh?', ['Een paar weken', 'Bijna een jaar', 'Ruim twee jaar', 'Sinds januari'], 1),
  ('Wat vindt Lotte van scones?', ['Ze vindt ze te zoet', 'Ze eet ze alleen op zondag', 'Ze vindt ze even lekker als jus', 'Ze vindt ze lekkerder dan Nederlandse koekjes'], 3),
  ('Wat zou Lotte doen als ze meer tijd had?', ['Naar huis gaan', 'Elke dag Engels oefenen', 'De eilanden in het hoge noorden verkennen', 'Een streek bij de grens bezoeken'], 2)),
]

if __name__ == '__main__':
    check_readings(PART, 'B1', range(130, 181, 10)); print('ok')
