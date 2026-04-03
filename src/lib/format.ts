export const formatSek = (n:number)=> new Intl.NumberFormat('uk-UA').format(Math.round(n))+' kr';
