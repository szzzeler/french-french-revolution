 // Five solid profiles share a shoulder line and distinct hairstyles.
export function portrait(parent:HTMLElement,i:number){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 64 72')
  svg.setAttribute('aria-hidden','true')
  const shape=document.createElementNS(svg.namespaceURI,'path')
  const hair=[
   'M14 40Q9 5 32 6Q54 5 51 40L44 46L20 45Z M24 9a9 9 0 1 1 18 0a9 9 0 1 1-18 0',
   'M16 28Q12 20 16 13L12 11Q22 11 25 5L27 8L40 4L39 8Q55 9 47 30Z',
   'M20 44Q7 51 3 44Q11 41 9 26Q8 13 19 14Q30 0 44 12Q52 18 48 36L42 43Z',
   'M16 28Q9 26 13 19Q11 10 20 11Q22 3 30 7Q38 0 43 9Q52 7 51 17Q58 24 48 31Z',
   'M15 36Q8 7 32 6Q53 6 51 31Q51 40 57 45Q42 50 32 42Q19 49 7 44Q14 42 15 36'
  ]
  shape.setAttribute('d','M2 70Q2 54 17 51L25 47V41Q16 35 16 23Q16 9 32 9Q48 9 48 23Q48 35 39 41V47L47 51Q62 54 62 70Z '+hair[i])
  shape.setAttribute('fill','currentColor')
  svg.append(shape);parent.append(svg)
 }
