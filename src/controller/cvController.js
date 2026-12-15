import { useEffect, useMemo, useReducer } from 'react';
import { clearCv, loadCv, saveCv } from '../services/cvStorage';
import { createInitialCv } from '../utils/cvFactories';
import { updateIn } from '../utils/objectPath';

const ACTION = Object.freeze({
  SET_FIELD: 'SET_FIELD',
  ADD_ITEM: 'ADD_ITEM',
  UPDATE_ITEM: 'UPDATE_ITEM',
  REMOVE_ITEM: 'REMOVE_ITEM',
  SET_SECTION_ORDER: 'SET_SECTION_ORDER',
  RESET: 'RESET',
});

export const cvReducer = (state, action) => {
  switch (action.type) {
    case ACTION.SET_FIELD:
      return updateIn(state, action.path, () => action.value);

    case ACTION.ADD_ITEM:
      return updateIn(state, action.path, (list) => [...list, action.item]);

    case ACTION.UPDATE_ITEM:
      return updateIn(state, action.path, (list) =>
        list.map((item) => (item.id === action.id ? { ...item, ...action.patch } : item)),
      );

    case ACTION.REMOVE_ITEM:
      return updateIn(state, action.path, (list) => list.filter((item) => item.id !== action.id));

    case ACTION.SET_SECTION_ORDER:
      return { ...state, sectionOrder: action.order };

    case ACTION.RESET:
      return createInitialCv();

    default:
      return state;
  }
};

/**
 * All CV state + actions. `path` is always an array of keys, e.g.
 *   setField(['profile', 'fullName'], 'Jane')
 *   addItem(['profile', 'phones'], createContact())
 *   updateItem(['experience'], id, { role: 'Engineer' })
 */
export const useCvController = () => {
  const [cv, dispatch] = useReducer(cvReducer, undefined, loadCv);

  // Debounced autosave.
  useEffect(() => {
    const timer = setTimeout(() => saveCv(cv), 400);
    return () => clearTimeout(timer);
  }, [cv]);

  const actions = useMemo(
    () => ({
      setField: (path, value) => dispatch({ type: ACTION.SET_FIELD, path, value }),
      addItem: (path, item) => dispatch({ type: ACTION.ADD_ITEM, path, item }),
      updateItem: (path, id, patch) => dispatch({ type: ACTION.UPDATE_ITEM, path, id, patch }),
      removeItem: (path, id) => dispatch({ type: ACTION.REMOVE_ITEM, path, id }),
      setSectionOrder: (order) => dispatch({ type: ACTION.SET_SECTION_ORDER, order }),
      reset: () => {
        clearCv();
        dispatch({ type: ACTION.RESET });
      },
    }),
    [],
  );

  return { cv, ...actions };
};
