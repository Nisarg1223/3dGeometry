import { useState } from 'react';
import View from './Selected';
import './index.css';
export default function Site({ config }) {
  const [values, setValues] = useState(config.values);
  const change = (key, value) =>
    setValues((old) => ({ ...old, ...(typeof key === 'string' ? { [key]: value } : key) }));
  return (
    <View
      published
      template={config.template}
      values={values}
      onChange={change}
      onDragEnd={() => {}}
      replay={0}
    />
  );
}
