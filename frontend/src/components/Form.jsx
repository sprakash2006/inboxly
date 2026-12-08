const fieldStyle = {
  width: '100%', padding: '9px 12px', borderRadius: 8,
  background: 'var(--surf-solid)', border: '1px solid var(--bdm)',
  color: 'var(--t1)', fontSize: 13, fontFamily: "'Plus Jakarta Sans',sans-serif",
  outline: 'none', boxSizing: 'border-box',
};

// These fields highlight their own border on focus. That must not cost the
// caller their own onFocus/onBlur: an earlier version defined both internally
// and silently dropped anything passed in, so a handler that saved on blur
// never ran and the failure was invisible.
const withFocusRing = (handler, paint) => (e) => {
  e.target.style.borderColor = paint;
  handler?.(e);
};

const focusRing = (onFocus) => withFocusRing(onFocus, 'var(--gbd)');
const blurRing = (onBlur) => withFocusRing(onBlur, 'var(--bdm)');

export const FLabel = ({ children, required }) => (
  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--t2)', letterSpacing: '.04em', marginBottom: 6 }}>
    {children} {required && <span style={{ color: '#dc2626' }}>*</span>}
  </label>
);

// Text fields default to a length cap so nothing unbounded reaches the API;
// a caller with a tighter (or looser) server limit passes its own maxLength.
export const FInput = ({ value, onChange, placeholder, type = 'text', onKeyDown, onFocus, onBlur, disabled, min, max, step, maxLength = 500, ...rest }) => (
  <input
    type={type} value={value ?? ''} onChange={onChange} placeholder={placeholder} maxLength={maxLength}
    onKeyDown={onKeyDown} disabled={disabled} min={min} max={max} step={step}
    style={{ ...fieldStyle, opacity: disabled ? .6 : 1 }}
    onFocus={focusRing(onFocus)} onBlur={blurRing(onBlur)}
    {...rest} />
);

export const FSelect = ({ value, onChange, options = [], children, disabled, placeholder, onFocus, onBlur, ...rest }) => (
  <select
    value={value ?? ''} onChange={onChange} disabled={disabled}
    style={{ ...fieldStyle, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .6 : 1 }}
    onFocus={focusRing(onFocus)} onBlur={blurRing(onBlur)}
    {...rest}>
    {placeholder && <option value="" style={{ background: '#ffffff', color: '#0f172a' }}>{placeholder}</option>}
    {options.map(o => (
      <option key={o.value} value={o.value} style={{ background: '#ffffff', color: '#0f172a' }}>
        {o.label}
      </option>
    ))}
    {children}
  </select>
);

export const FTextarea = ({ value, onChange, placeholder, rows = 4, disabled, onFocus, onBlur, maxLength = 5000, ...rest }) => (
  <textarea
    value={value ?? ''} onChange={onChange} placeholder={placeholder} rows={rows} disabled={disabled} maxLength={maxLength}
    style={{ ...fieldStyle, resize: 'vertical', lineHeight: 1.5, opacity: disabled ? .6 : 1 }}
    onFocus={focusRing(onFocus)} onBlur={blurRing(onBlur)}
    {...rest} />
);
