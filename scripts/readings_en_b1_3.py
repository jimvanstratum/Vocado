#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""readings_en_b1_3.py — Engelse leesteksten B1 (toetslessen 250–300)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from en_common import R, check_readings
PART = [
R(250, 'B1', 'A visit to Parliament', """
Last month our class travelled to London to visit Parliament. Our local MP, Mrs Patel, met us at the entrance and showed us round the House of Commons. She explained how the cabinet and the opposition discuss a new policy before they pass a law. "It is said that politicians only argue," she laughed, "but most of the time we simply listen."
In the afternoon we held our own election. Each candidate gave a short talk about one subject: equality, human rights or the local food bank. Then every pupil became a voter and received a ballot paper. I was not used to speaking in front of so many people, and I was so nervous that my hands were shaking! Nobody won a majority, so two groups had to form a coalition.
On the train home, our teacher said that every citizen has a duty to take part in a democracy. I am only fourteen, but I am already looking forward to my first real polling station.
""",
  ('Wie leidde de klas rond?', ['De burgemeester van Londen', 'Het plaatselijke parlementslid', 'De premier', 'Een rechter'], 1),
  ('Waarom moesten twee groepen een coalitie vormen?', ['Omdat de leraar dat wilde', 'Omdat er te weinig kandidaten waren', 'Omdat de tijd op was', 'Omdat niemand een meerderheid haalde'], 3),
  ('Wat zei de leraar in de trein?', ['Dat elke burger de plicht heeft om mee te doen aan de democratie', 'Dat politici alleen maar ruziemaken', 'Dat de klas volgend jaar teruggaat', 'Dat stemmen pas vanaf eenentwintig mag'], 0)),
R(260, 'B1', 'An email that changed everything', """
Sophie Clark had always wanted to work for Greenleaf, a company in Bristol that exports tea to more than thirty countries. When she saw a vacancy on their website, she wrote a covering letter straight away. "Dear Sir or Madam," it began, "I am writing to apply for the position of sales assistant." She enclosed a reference and finished with "Yours faithfully".
A week later she was invited to the head office. The line manager asked about her greatest strength and her biggest weakness. "I am good at working independently," Sophie said, "but I am also a team player."
Then she had to give a short presentation. Firstly, she showed a graph of the company's market share. To sum up, she pointed out that the firm could expand as long as it found a reliable supplier.
The next morning an email arrived: "We would be delighted to offer you the job, provided that you can start in May. I look forward to hearing from you." Sophie accepted before her first tea break.
""",
  ('Wat exporteert Greenleaf?', ['Koffie', 'Kaas', 'Thee', 'Boeken'], 2),
  ('Wat liet Sophie zien in haar presentatie?', ['Een grafiek van het marktaandeel', 'Een film over Bristol', 'Haar diploma', 'Een nieuw product'], 0),
  ('Onder welke voorwaarde krijgt Sophie de baan?', ['Als ze naar Londen verhuist', 'Als ze in mei kan beginnen', 'Als ze een cursus volgt', 'Als ze een tweede referentie stuurt'], 1)),
R(270, 'B1', 'A night at the observatory', """
Dr Amira Hassan is a scientist at an observatory in the north of England. During the day she works in a laboratory, but at night she studies the universe through a huge telescope. "The more I see, the more questions I have," she says.
Last winter she nearly missed an eclipse of the moon. She had slipped on the ice and was taken to A&E. "Keep still and breathe in," the nurse said. The X-ray showed that nothing was broken, so she was given a bandage and a painkiller and was discharged the same evening. She reached the telescope just in time.
Amira often visits schools. She lets pupils measure the speed of a toy spacecraft and explains what gravity is. "A telescope is used for looking far away," she tells them, "and a microscope is used for looking at tiny things, such as bacteria. Both have led to one discovery after another."
Her advice to young people is simple: stay curious, do your own experiment, and always ask for evidence.
""",
  ('Waarom ging Amira naar de spoedeisende hulp?', ['Ze had hoge koorts', 'Ze was flauwgevallen', 'Ze had zich gebrand', 'Ze was uitgegleden op het ijs'], 3),
  ('Wat liet de röntgenfoto zien?', ['Dat haar pols gebroken was', 'Dat er niets gebroken was', 'Dat ze geopereerd moest worden', 'Dat ze een week moest blijven'], 1),
  ('Waarvoor dient een microscoop volgens Amira?', ['Om heel kleine dingen te bekijken', 'Om naar de sterren te kijken', 'Om de zwaartekracht te meten', 'Om foto\'s van de maan te maken'], 0)),
R(280, 'B1', 'The big weekend', """
Next Saturday is Grandad's eightieth birthday, and the whole family is planning a surprise party in his garden. There is only one problem: the garden looks terrible.
So on Friday everyone got to work. Dad mowed the lawn and cut the hedge, while Aunt Carol swept the path and mended the old deckchair. My brother Jack found a leak in the hosepipe. "It keeps dripping," he said, "and the shed door won't close." Luckily, our neighbour is a handyman, and he lent us his toolbox.
Mum had her hair cut in the morning and spent the afternoon in the kitchen. She chopped vegetables, stirred a huge pan of soup and let it simmer on a low heat. I did the washing-up, twice, and helped to decorate the garden.
On Saturday we threw the party. Thirty guests turned up, some of them in fancy dress. Grandad gave a short speech and blew out the candles. "The garden has never looked so tidy," he said. "You should throw a party every week!"
""",
  ('Waarom geeft de familie een feest?', ['Omdat opa tachtig wordt', 'Omdat de tuin klaar is', 'Omdat Jack geslaagd is', 'Omdat mama jarig is'], 0),
  ('Wat was er mis met de tuinslang?', ['Hij was te kort', 'Hij was zoek', 'Hij lekte', 'Hij zat in de knoop'], 2),
  ('Wat deed de verteller?', ['Het gras maaien', 'De heg knippen', 'Soep koken', 'Afwassen en helpen versieren'], 3)),
R(290, 'B1', 'A phone call to the bookshop', """
"Good morning, Bailey's Books. Who's calling, please?"
"This is Mr Green. I'm afraid I would like to complain. I ordered a book of English proverbs last week, but half of the pages are missing. This is not the first time, either."
"Oh dear, that is unacceptable. Hold the line, please; I'll put you through to the person in charge."
The line was engaged, so Mr Green had to call back later. This time the manager answered.
"I do apologise, Mr Green. The book was clearly faulty. We will send you a new copy today, and you will get five pounds off your next order as compensation."
"That's very kind of you. To be honest, I thought you would turn down my request."
"Not at all! We would never let down a regular customer. Better late than never, as the saying goes."
Mr Green laughed. "You've hit the nail on the head. Fair enough, I'm not angry any more."
He hung up, over the moon, and made himself a cuppa in front of the telly.
""",
  ('Wat was er mis met het boek?', ['Het was het verkeerde boek', 'De helft van de bladzijden ontbrak', 'Het kwam te laat aan', 'Het was te duur'], 1),
  ('Waarom moest meneer Green later terugbellen?', ['De winkel was gesloten', 'Hij had geen bestelnummer', 'De lijn was bezet', 'De manager was op vakantie'], 2),
  ('Wat krijgt meneer Green als compensatie?', ['Vijf pond korting op zijn volgende bestelling', 'Twee gratis boeken', 'Zijn geld terug', 'Een cadeaubon van tien pond'], 0)),
R(300, 'B1', 'You did it!', """
Congratulations! If you can read this text, you have reached the end of B1. Three hundred lessons ago, you could only say "hello" and "thank you". Now you know more than 2,400 words. It took real perseverance to complete the course, and you did it!
Think about what you can do now. You can tell a story about the past, give your opinion and explain what you would do if you won a million pounds. You can write a formal letter, make a phone call and complain politely when something is faulty. You even know that "actual" does not mean "actueel" and that a British chef is not your boss.
Of course, there will still be days when you cannot find the right word. Never mind! Even native speakers come across words they do not know. Fluency is not about speaking without mistakes; it is about speaking with confidence.
So read English books, watch British films and, if possible, talk to people. On the whole, you can get by almost anywhere now. That is your reward. Keep it up: the next level is waiting for you!
""",
  ('Hoeveel woorden ken je nu volgens de tekst?', ['Ongeveer 300', 'Precies 1000', 'Bijna 2000', 'Ruim 2400'], 3),
  ('Wat is vloeiend spreken volgens de tekst?', ['Spreken zonder fouten', 'Spreken met zelfvertrouwen', 'Heel snel spreken', 'Spreken zonder accent'], 1),
  ('Welk advies geeft de tekst?', ['Stop nu met oefenen', 'Leer elke dag tien spreekwoorden', 'Lees, kijk films en praat met mensen', 'Begin opnieuw bij les 1'], 2)),
]
if __name__ == '__main__':
    check_readings(PART, 'B1', range(250, 301, 10)); print('ok')
