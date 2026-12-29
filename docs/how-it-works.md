# How it works

## 1. Two numbers describe how somebody sees

An eye clinic measures two things. The smallest letters that you can read are your **acuity**. The palest letters that you can read are your **contrast sensitivity**. The site uses 20/80 and a contrast score of 1.3, which can be changed.

From these two numbers follows a curve: for every size of detail, the faintest contrast that can be seen. The curve is from [Thompson and others (2017)](https://doi.org/10.1364/JOSAA.34.000583). In [20 people with low vision](https://doi.org/10.1167/iovs.15-18084), the curve had the usual shape, only shifted.

## 2. The filter removes what is below the curve

A picture is split into bands, from fine detail to large shapes. In each band, everything fainter than the curve is taken away. What is left is added up again.

So pale text disappears before dark text of the same size. A plain blur cannot do that. [How the live version was chosen](adr/0001-filter-live-pages-with-svg.md).

The filter needs to know how large things are for you. It assumes 96 pixels per inch and 60 cm to the screen, or 35 cm on a phone. You can set both, with a bank card and a slider.

## 3. The other views

| View | What is done | Based on |
| --- | --- | --- |
| The middle is missing | A blurred spot, 7 degrees wide, fading at its edge | [29 people](https://openaccess.city.ac.uk/id/eprint/18722/): blur 13, missing parts 10, distortion 7. Most rejected the usual picture with a black spot |
| Patches are missing | Six blurred patches around the centre | [50 people](https://openaccess.city.ac.uk/id/eprint/6157/): 54 percent chose blurred patches, nobody chose black ones or a black tunnel |
| Red looks like green | A matrix for eyes without green cones | [Machado and others (2009)](https://doi.org/10.1109/TVCG.2009.113) |
| Every word is work | Words are spelled as they sound | An analogy, see below |
| The screen is off | The page is read out in the words of NVDA, a free screen reader | The [names that the browser computes](https://www.w3.org/TR/accname-1.2/) |

## 4. The terminal tool

It opens a page in Chrome, takes a picture and filters it. Then it checks every text: how high is a small x, and what is its contrast in the picture? With the curve from part 1, it knows whether somebody could read it. People can enlarge a page, so a text only counts if it stays unreadable at 200 percent, which is what [WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) asks for.

It does not check texts inside pictures or form fields. And it says what is impossible to read, not what is comfortable. Comfortable reading needs letters that are a good deal larger.

## Questions that people ask

**Is this what these people see?**
No. It shows which information is lost. Nobody can see through the eyes of another person, and the brain does a lot that a filter does not. People with glaucoma often do not notice that something is missing.

**Why do the spot and the patches follow my pointer?**
They should follow your eyes, but that needs an eye tracker. So you have to be honest and look at the pointer.

**Is misspelled text not wrong for dyslexia?**
It is an analogy. Dyslexia is difficulty with reading and spelling words, in accuracy or speed, although there are many differences from person to person. Respelled words make you slow in a similar place: you have to turn letters into sounds. Letters that jump would show something that most people with dyslexia do not have.

**Why is there no special font for dyslexia?**
In [a study with children](https://doi.org/10.1007/s11881-016-0127-1), OpenDyslexic made reading neither faster nor more correct. More space between letters helped in [some studies](https://doi.org/10.1073/pnas.1205566109). Short sentences and clear words help everybody.

**Is the second try not easier anyway?**
Yes. You know the clinic by then, and the question is another one. The two times are a story, not an experiment, and the site says so.

**How exact is the live filter?**
On average 0.04 logMAR from the published method, less than half a line on an eye chart. Very pale text can stay readable a little too long.

**Do I pass WCAG when the tool finds nothing?**
No. It checks one thing. Use an accessibility checker too, try your page with a keyboard and a screen reader, and ask people who use them every day.
