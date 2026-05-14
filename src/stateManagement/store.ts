import { create } from 'zustand';

type StoreState = {
    count: number;
    increment: () => void;
    decrement: () => void;
}


export const store = create<StoreState>((set) => ({
    count: 0,
    increment: () => { set((state)=>({count: state.count + 1}))},
    decrement : () => { set((state)=>({count: state.count -1 }))}
    
}));