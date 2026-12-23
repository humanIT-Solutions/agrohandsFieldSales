
export const getCookie = (name, cookie) => {
    const ck = cookie || (typeof document !== 'undefined' && document.cookie);
    if (!ck) return false;
    const cookies = ck.split(';').map(c => c.trim());
    const found = cookies.find(c => c.startsWith(`${name}=`));
    if (!found) return false;

    const value = found.substring(name.length + 1);
    try { return JSON.parse(decodeURIComponent(value)); }
    catch (e) { return value; }
};

export const setCookie = (name, value, hours, context, samesitenone) => {
    // console.log('setCookie >> ', name, value, days, !!(context), samesitenone," <<<<<<<<<<<")
    let expires = "";
    if (hours) {
        const date = new Date();
        date.setTime(date.getTime() + (hours * 60 * 60 * 1000));
        expires = "; expires=" + date.toUTCString();
    }
    let cookieToSet = name + "=" + (value || "") + expires + "; path=/;";
    if (samesitenone) {
        cookieToSet += "SameSite=None;Secure;domain=.agrohands.com;";
    } else {
        // Harden by default: Lax blocks cross-site sends; Secure on HTTPS pages.
        const isHttps = typeof window !== "undefined" && window.location?.protocol === "https:";
        cookieToSet += " SameSite=Lax;" + (isHttps ? " Secure;" : "");
    }
    if (context && context.res) {
        let res = context.res
        let headers = res.getHeader("Set-Cookie") || []
        if (typeof headers == "string") headers = [headers]
        headers.push(cookieToSet)
        res.setHeader.call(res, 'Set-Cookie', headers);
    } else {
        document.cookie = cookieToSet;
    }

}

export const eraseCookie = (name, context, jd = 0) => {
    let cookieToSet = name + '=; Max-Age=-99999999; path=/; ' + (jd ? ' domain=.agrohands.com;' : ' ');
    if (context && context.res) {
        let res = context.res
        let headers = res.getHeader("Set-Cookie") || []
        if (typeof headers == "string") headers = [headers]
        headers.push(cookieToSet)
        res.setHeader.call(res, 'Set-Cookie', headers);
    } else {
        document.cookie = cookieToSet
    }
}