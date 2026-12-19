import itertools

def transliterate_uzbek(text: str) -> list[str]:
    text = text.lower().strip()
    
    # 1. Base mappings
    lat_to_cyr = {
        "sh": "ш", "ch": "ч", "o'": "ў", "g'": "ғ", "o‘": "ў", "g‘": "ғ", 
        "yo'": "йў", "yo": "ё", "ya": "я", "yu": "ю", "a": "а", "b": "б", 
        "d": "д", "e": "е", "f": "ф", "g": "г", "h": "ҳ", "i": "и", "j": "ж", 
        "k": "к", "l": "л", "m": "м", "n": "н", "o": "о", "p": "п", "q": "қ", 
        "r": "р", "s": "с", "t": "т", "u": "у", "v": "в", "x": "х", "y": "й", 
        "z": "з", "'": "ъ", "‘": "ъ"
    }

    cyr_to_lat = {
        "ш": "sh", "ч": "ch", "ў": "o'", "ғ": "g'", "ё": "yo", "я": "ya", "ю": "yu",
        "а": "a", "б": "b", "д": "d", "е": "e", "э": "e", "ф": "f", "г": "g", "ҳ": "h",
        "и": "i", "ж": "j", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p",
        "қ": "q", "р": "r", "с": "s", "т": "t", "у": "u", "в": "v", "х": "x", "й": "y",
        "з": "z", "ъ": "'", "ь": ""
    }

    def convert(w: str, mapping: dict) -> str:
        keys = sorted(mapping.keys(), key=len, reverse=True)
        res = w
        for k in keys:
            res = res.replace(k, mapping[k])
        return res

    variants = {text}

    is_latin = any(c in "abcdefghijklmnopqrstuvwxyz" for c in text)
    if is_latin:
        # Strip all apostrophes to get a base word
        base_word = text.replace("'", "").replace("‘", "").replace("`", "")
        
        # Build options for each character
        # We will split the base_word into letters. But wait, "sh", "ch" are 2 letters.
        # It's easier to just do a naive substitution for o, g, q, x, h
        
        # We can just generate a few common forms directly:
        variants.add(base_word) # qogoz
        variants.add(convert(base_word, lat_to_cyr)) # қогоз (with g -> г, o -> о)
        
        # Soft cyrillic
        soft_cyr = convert(base_word, lat_to_cyr).replace("қ", "к").replace("ҳ", "х")
        variants.add(soft_cyr) # когоз
        
        # Hard cyrillic (with ғ and ў where appropriate)
        # It's hard to guess. But if the word is exactly "qogoz", we know it's "қоғоз".
        # Let's just generate permutations for o and g.
        import re
        # Find all positions of 'o' and 'g'
        parts = []
        for char in base_word:
            if char == 'o':
                parts.append(["o", "o'"])
            elif char == 'g':
                parts.append(["g", "g'"])
            else:
                parts.append([char])
                
        # Generate all string combinations from parts
        # limit to 16 combinations to avoid explosion
        combs = list(itertools.product(*parts))[:16]
        for c in combs:
            latin_var = "".join(c)
            variants.add(latin_var)
            variants.add(convert(latin_var, lat_to_cyr))

    is_cyrillic = any(c in "абвгдеёжзийклмнопрстуфхцчшщъыьэюяўғқҳ" for c in text)
    if is_cyrillic:
        variants.add(convert(text, cyr_to_lat))
        
        # Strip diacritics
        base_cyr = text.replace("ў", "о").replace("ғ", "г").replace("қ", "к").replace("ҳ", "х").replace("ъ", "")
        variants.add(base_cyr)
        variants.add(convert(base_cyr, cyr_to_lat))
        
        # Permutations for cyrillic
        parts = []
        for char in base_cyr:
            if char == 'о':
                parts.append(["о", "ў"])
            elif char == 'г':
                parts.append(["г", "ғ"])
            elif char == 'к':
                parts.append(["к", "қ"])
            elif char == 'х':
                parts.append(["х", "ҳ"])
            else:
                parts.append([char])
        
        combs = list(itertools.product(*parts))[:16]
        for c in combs:
            cyr_var = "".join(c)
            variants.add(cyr_var)
            variants.add(convert(cyr_var, cyr_to_lat))

    # Remove duplicates and empty strings
    base_variants = list(v for v in variants if v)
    
    # Add UPPERCASE and Capitalized versions because postgres ILIKE might fail for Cyrillic depending on collation
    final_variants = set()
    for v in base_variants:
        final_variants.add(v)
        final_variants.add(v.upper())
        final_variants.add(v.capitalize())
        
    return list(final_variants)
