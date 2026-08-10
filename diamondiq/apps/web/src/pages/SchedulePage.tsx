import {useNavigate } from 'react-router-dom';
import Schedule from '../components/Schedule';

export default function SchedulePage() {
    const navigate = useNavigate()
    return (
        <Schedule />
    );
}